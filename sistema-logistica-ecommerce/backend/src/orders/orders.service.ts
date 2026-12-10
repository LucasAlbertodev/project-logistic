import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { In, Not, Repository } from 'typeorm';
import {
  EstadoOperario,
  EstadoPedido,
  Prioridad,
  PrioridadIncidencia,
  TipoOperario,
} from '../common/enums';
import { Incidencia, Operario, Pedido, ProductoPedido } from '../common/entities';
import type { HistorialEvento } from '../common/interfaces';
import {
  AdvanceDto,
  AssignDto,
  ChangeStatusDto,
  CreateIncidentDto,
  ResolveIncidentDto,
} from './dto/order-actions.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import {
  HAPPY_PATH,
  SLA_HOURS,
  TERMINAL_STATES,
  allowedNext,
  isTerminal,
} from './lifecycle';
import type { IncidentView, OperatorRef, OrderStats, OrderView } from './order.view';
import { OrdersGateway } from './orders.gateway';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Pedido) private readonly orders: Repository<Pedido>,
    @InjectRepository(Incidencia) private readonly incidents: Repository<Incidencia>,
    @InjectRepository(Operario) private readonly operators: Repository<Operario>,
    private readonly gateway: OrdersGateway,
  ) {}

  // ---------- queries ----------

  async list(query: QueryOrdersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const qb = this.orders
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.productos', 'prod')
      .leftJoinAndSelect('p.incidencias', 'inc');

    if (query.status) {
      qb.andWhere('p.estado IN (:...status)', { status: this.csv(query.status) });
    }
    if (query.priority) {
      qb.andWhere('p.prioridad IN (:...priority)', { priority: this.csv(query.priority) });
    }
    if (query.active) {
      qb.andWhere('p.estado NOT IN (:...terminal)', { terminal: TERMINAL_STATES });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        '(p.numeroOrden ILIKE :s OR p.cliente ILIKE :s OR p.destino ILIKE :s)',
        { s: `%${query.search.trim()}%` },
      );
    }

    const [rows, total] = await qb
      .orderBy('p.fechaActualizacion', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data: await this.toViews(rows), total, page, limit };
  }

  async getByRef(ref: string): Promise<OrderView> {
    const pedido = await this.findByRef(ref);
    return (await this.toViews([pedido]))[0];
  }

  async stats(): Promise<OrderStats> {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);

    const grouped = await this.orders
      .createQueryBuilder('p')
      .select('p.estado', 'estado')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.estado')
      .getRawMany<{ estado: string; count: string }>();
    const byStatus: Record<string, number> = {};
    for (const g of grouped) byStatus[g.estado] = Number(g.count);

    const byPriorityRaw = await this.orders
      .createQueryBuilder('p')
      .select('p.prioridad', 'prioridad')
      .addSelect('COUNT(*)', 'count')
      .where('p.estado NOT IN (:...terminal)', { terminal: TERMINAL_STATES })
      .groupBy('p.prioridad')
      .getRawMany<{ prioridad: string; count: string }>();
    const byPriority: Record<string, number> = {};
    for (const g of byPriorityRaw) byPriority[g.prioridad] = Number(g.count);

    const active = await this.orders.count({
      where: { estado: Not(In(TERMINAL_STATES)) },
    });
    const overdue = await this.orders
      .createQueryBuilder('p')
      .where('p.estado NOT IN (:...terminal)', { terminal: TERMINAL_STATES })
      .andWhere('p.horaEstimadaEntrega < :now', { now })
      .getCount();
    const deliveredToday = await this.orders
      .createQueryBuilder('p')
      .where('p.estado = :s', { s: EstadoPedido.ENTREGADO })
      .andWhere('p.fechaActualizacion >= :d', { d: startOfDay })
      .getCount();
    const avg = await this.orders
      .createQueryBuilder('p')
      .select('AVG(p.tiempoTotal)', 'avg')
      .where('p.estado = :s', { s: EstadoPedido.ENTREGADO })
      .getRawOne<{ avg: string | null }>();
    const openIncidents = await this.incidents.count({ where: { resuelta: false } });

    const ops = await this.operators.find({ where: { activo: true } });

    return {
      active,
      deliveredToday,
      overdue,
      openIncidents,
      avgDeliveryMinutes: avg?.avg ? Math.round(Number(avg.avg)) : null,
      byStatus,
      byPriority,
      operators: {
        available: ops.filter((o) => o.estadoActual === EstadoOperario.DISPONIBLE).length,
        busy: ops.filter((o) => o.estadoActual === EstadoOperario.OCUPADO).length,
        total: ops.length,
      },
    };
  }

  // ---------- commands ----------

  async create(dto: CreateOrderDto, user = 'system'): Promise<OrderView> {
    const priority = dto.priority ?? Prioridad.NORMAL;
    const now = new Date();
    const orderNumber = await this.nextOrderNumber();

    const pedido = this.orders.create({
      numeroOrden: orderNumber,
      estado: EstadoPedido.PAGO_CONFIRMADO,
      prioridad: priority,
      cliente: dto.customer.trim(),
      email: dto.email,
      telefono: dto.phone,
      destino: dto.destination.trim(),
      fragil: dto.fragile ?? false,
      valorDeclarado: dto.declaredValue,
      observaciones: dto.notes,
      qrCode: orderNumber,
      horaEstimadaEntrega: new Date(now.getTime() + SLA_HOURS[priority] * 3_600_000),
      historial: [
        {
          timestamp: now,
          estado: EstadoPedido.PAGO_CONFIRMADO,
          usuario: user,
          descripcion: 'Pedido recibido y pago confirmado',
        },
      ],
      checkpoints: [],
      productos: dto.items.map((i) =>
        Object.assign(new ProductoPedido(), {
          sku: i.sku?.trim() || this.skuFrom(i.name),
          nombre: i.name.trim(),
          cantidad: i.quantity,
          ubicacion: i.location,
        }),
      ),
    });
    const saved = await this.orders.save(pedido);
    await this.broadcast();
    return (await this.toViews([saved]))[0];
  }

  async advance(ref: string, dto: AdvanceDto): Promise<OrderView> {
    const pedido = await this.findByRef(ref);
    const next = HAPPY_PATH[pedido.estado];
    if (!next) {
      throw new ConflictException(
        `El pedido ${pedido.numeroOrden} está en ${pedido.estado} y no puede avanzar automáticamente`,
      );
    }
    return this.applyTransition(pedido, next, dto.user ?? 'system');
  }

  async changeStatus(ref: string, dto: ChangeStatusDto): Promise<OrderView> {
    const pedido = await this.findByRef(ref);
    return this.applyTransition(pedido, dto.status, dto.user ?? 'system', dto.note);
  }

  async assign(ref: string, dto: AssignDto): Promise<OrderView> {
    const pedido = await this.findByRef(ref);
    if (isTerminal(pedido.estado)) {
      throw new ConflictException('No se puede asignar un operario a un pedido finalizado');
    }
    const operator = await this.operators.findOne({ where: { id: dto.operatorId } });
    if (!operator || !operator.activo) {
      throw new NotFoundException('Operario no encontrado o inactivo');
    }

    const isCourier = operator.tipo === TipoOperario.REPARTIDOR;
    const isFloor = [TipoOperario.PREPARADOR, TipoOperario.PICKER, TipoOperario.EMPACADOR].includes(
      operator.tipo,
    );
    if (!isCourier && !isFloor) {
      throw new BadRequestException(`Un operario de tipo ${operator.tipo} no puede asignarse a un pedido`);
    }

    const previousId = isCourier ? pedido.repartidorAsignado : pedido.preparadorAsignado;
    if (previousId && previousId !== operator.id) {
      await this.detachOperator(previousId, pedido.id);
    }
    if (isCourier) pedido.repartidorAsignado = operator.id;
    else pedido.preparadorAsignado = operator.id;

    operator.pedidosAsignados = [...new Set([...(operator.pedidosAsignados ?? []), pedido.id])];
    operator.estadoActual = EstadoOperario.OCUPADO;
    await this.operators.save(operator);

    pedido.historial = [
      ...pedido.historial,
      this.event(pedido.estado, 'system', `Asignado a ${operator.nombre} (${operator.tipo})`),
    ];
    await this.orders.save(pedido);
    await this.broadcast();
    return (await this.toViews([pedido]))[0];
  }

  async reportIncident(ref: string, dto: CreateIncidentDto): Promise<OrderView> {
    const pedido = await this.findByRef(ref);
    if (isTerminal(pedido.estado)) {
      throw new ConflictException('No se pueden reportar incidencias en un pedido finalizado');
    }
    const priority = dto.priority ?? PrioridadIncidencia.MEDIA;
    const incident = this.incidents.create({
      tipo: dto.type,
      descripcion: dto.description,
      usuario: dto.user ?? 'system',
      productoAfectado: dto.affectedProduct,
      prioridad: priority,
      resuelta: false,
      pedido,
    });
    await this.incidents.save(incident);

    const critical = priority === PrioridadIncidencia.ALTA || priority === PrioridadIncidencia.CRITICA;
    const canHold = allowedNext(pedido.estado).includes(EstadoPedido.RETENIDO);
    const fresh = await this.findByRef(pedido.id);
    let view: OrderView;
    if (critical && canHold) {
      view = await this.applyTransition(
        fresh,
        EstadoPedido.RETENIDO,
        dto.user ?? 'system',
        `Retenido por incidencia ${dto.type}`,
      );
    } else {
      view = (await this.toViews([fresh]))[0];
      await this.broadcast();
    }
    this.gateway.emitAlert(
      `Incidencia ${priority} en ${pedido.numeroOrden}: ${dto.description}`,
      view,
    );
    return view;
  }

  async resolveIncident(incidentId: string, dto: ResolveIncidentDto): Promise<OrderView> {
    if (!UUID_RE.test(incidentId)) throw new NotFoundException('Incidencia no encontrada');
    const incident = await this.incidents.findOne({
      where: { id: incidentId },
      relations: { pedido: true },
    });
    if (!incident) throw new NotFoundException('Incidencia no encontrada');
    if (incident.resuelta) throw new ConflictException('La incidencia ya está resuelta');

    incident.resuelta = true;
    incident.solucion = dto.solution;
    incident.resueltoP = dto.user ?? 'system';
    incident.fechaResolucion = new Date();
    await this.incidents.save(incident);

    const pedido = await this.findByRef(incident.pedido.id);
    pedido.historial = [
      ...pedido.historial,
      this.event(pedido.estado, dto.user ?? 'system', `Incidencia resuelta: ${dto.solution}`),
    ];
    await this.orders.save(pedido);
    await this.broadcast();
    return (await this.toViews([pedido]))[0];
  }

  async listIncidents(resolved?: boolean): Promise<IncidentView[]> {
    const rows = await this.incidents.find({
      where: resolved === undefined ? {} : { resuelta: resolved },
      order: { timestamp: 'DESC' },
      take: 100,
    });
    return rows.map((r) => this.incidentView(r));
  }

  async qrPayload(ref: string): Promise<string> {
    return (await this.findByRef(ref)).numeroOrden;
  }

  // ---------- internals ----------

  private async applyTransition(
    pedido: Pedido,
    to: EstadoPedido,
    user: string,
    note?: string,
  ): Promise<OrderView> {
    const previous = this.previousActiveState(pedido);
    const allowed = allowedNext(pedido.estado, previous);
    if (!allowed.includes(to)) {
      throw new ConflictException(
        `Transición inválida: ${pedido.estado} → ${to}. Permitidas: ${allowed.join(', ') || 'ninguna'}`,
      );
    }

    const now = new Date();
    const last = pedido.historial[pedido.historial.length - 1];
    const duration = last
      ? Math.round((now.getTime() - new Date(last.timestamp).getTime()) / 60000)
      : undefined;
    pedido.historial = [
      ...pedido.historial.slice(0, -1),
      ...(last ? [{ ...last, duracion: duration }] : []),
      this.event(to, user, note ?? `Estado: ${to}`),
    ];
    pedido.estado = to;
    if (to === EstadoPedido.ENTREGADO) {
      pedido.tiempoTotal = Math.round((now.getTime() - new Date(pedido.fechaCreacion).getTime()) / 60000);
    }
    const saved = await this.orders.save(pedido);
    if (isTerminal(to)) await this.releaseOperators(saved, to === EstadoPedido.ENTREGADO);
    await this.broadcast();
    return (await this.toViews([saved]))[0];
  }

  private previousActiveState(p: Pedido): EstadoPedido | undefined {
    if (p.estado !== EstadoPedido.RETENIDO) return undefined;
    for (let i = p.historial.length - 2; i >= 0; i--) {
      if (p.historial[i].estado !== EstadoPedido.RETENIDO) return p.historial[i].estado;
    }
    return undefined;
  }

  private async releaseOperators(p: Pedido, delivered: boolean) {
    for (const id of [p.preparadorAsignado, p.repartidorAsignado]) {
      if (id) await this.detachOperator(id, p.id, delivered);
    }
  }

  private async detachOperator(operatorId: string, pedidoId: string, countDone = false) {
    const op = await this.operators.findOne({ where: { id: operatorId } });
    if (!op) return;
    op.pedidosAsignados = (op.pedidosAsignados ?? []).filter((x) => x && x !== pedidoId);
    if (op.pedidosAsignados.length === 0 && op.estadoActual === EstadoOperario.OCUPADO) {
      op.estadoActual = EstadoOperario.DISPONIBLE;
    }
    if (countDone) op.productividadHoy = (op.productividadHoy ?? 0) + 1;
    await this.operators.save(op);
  }

  private async findByRef(ref: string): Promise<Pedido> {
    const where = UUID_RE.test(ref) ? { id: ref } : { numeroOrden: ref.toUpperCase() };
    const pedido = await this.orders.findOne({ where });
    if (!pedido) throw new NotFoundException(`Pedido ${ref} no encontrado`);
    return pedido;
  }

  private async nextOrderNumber(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const candidate = `QR-${randomBytes(3).toString('hex').slice(0, 5).toUpperCase()}`;
      if (!(await this.orders.exists({ where: { numeroOrden: candidate } }))) return candidate;
    }
    throw new ConflictException('No se pudo generar un número de pedido único');
  }

  private skuFrom(name: string): string {
    const slug = name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24);
    return `SKU-${slug || 'ITEM'}`;
  }

  private csv(value: string): string[] {
    return value.split(',').map((v) => v.trim().toUpperCase()).filter(Boolean);
  }

  private event(estado: EstadoPedido, usuario: string, descripcion: string): HistorialEvento {
    return { timestamp: new Date(), estado, usuario, descripcion };
  }

  private async broadcast() {
    const { data } = await this.list({ active: true, limit: 100 });
    this.gateway.emitQueue(data);
    this.gateway.emitStats(await this.stats());
  }

  private incidentView(i: Incidencia): IncidentView {
    return {
      id: i.id,
      type: i.tipo,
      description: i.descripcion,
      priority: i.prioridad,
      user: i.usuario,
      affectedProduct: i.productoAfectado ?? null,
      resolved: i.resuelta,
      solution: i.solucion ?? null,
      createdAt: new Date(i.timestamp).toISOString(),
      resolvedAt: i.fechaResolucion ? new Date(i.fechaResolucion).toISOString() : null,
    };
  }

  private async toViews(rows: Pedido[]): Promise<OrderView[]> {
    const ids = [...new Set(rows.flatMap((r) => [r.preparadorAsignado, r.repartidorAsignado]).filter(Boolean))];
    const ops = ids.length ? await this.operators.find({ where: { id: In(ids) } }) : [];
    const ref = (id?: string): OperatorRef | null => {
      const op = ops.find((o) => o.id === id);
      return op ? { id: op.id, name: op.nombre } : null;
    };
    const now = Date.now();

    return rows.map((p) => {
      const incidents = [...(p.incidencias ?? [])]
        .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
        .map((i) => this.incidentView(i));
      const items = (p.productos ?? []).map((x) => ({
        sku: x.sku,
        name: x.nombre,
        quantity: x.cantidad,
        location: x.ubicacion ?? null,
      }));
      return {
        id: p.id,
        orderNumber: p.numeroOrden,
        customer: p.cliente,
        email: p.email ?? null,
        phone: p.telefono ?? null,
        destination: p.destino,
        priority: p.prioridad,
        status: p.estado,
        items,
        itemsCount: items.reduce((n, i) => n + i.quantity, 0),
        picker: ref(p.preparadorAsignado),
        courier: ref(p.repartidorAsignado),
        fragile: p.fragil,
        declaredValue: p.valorDeclarado != null ? Number(p.valorDeclarado) : null,
        notes: p.observaciones ?? null,
        createdAt: new Date(p.fechaCreacion).toISOString(),
        updatedAt: new Date(p.fechaActualizacion).toISOString(),
        estimatedDelivery: p.horaEstimadaEntrega ? new Date(p.horaEstimadaEntrega).toISOString() : null,
        overdue:
          !isTerminal(p.estado) && !!p.horaEstimadaEntrega && new Date(p.horaEstimadaEntrega).getTime() < now,
        totalMinutes: p.tiempoTotal ?? null,
        nextStates: allowedNext(p.estado, this.previousActiveState(p)),
        canAdvance: HAPPY_PATH[p.estado] !== undefined,
        openIncidents: incidents.filter((i) => !i.resolved).length,
        history: (p.historial ?? []).map((h) => ({
          timestamp: new Date(h.timestamp).toISOString(),
          status: h.estado,
          user: h.usuario,
          description: h.descripcion,
        })),
        incidents,
      };
    });
  }
}
