import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Operario, Pedido } from '../common/entities';
import { Prioridad, PrioridadIncidencia, TipoIncidencia, TipoOperario } from '../common/enums';
import { OrdersService } from './orders.service';

const OPERATORS: { nombre: string; tipo: TipoOperario }[] = [
  { nombre: 'Martín Pérez', tipo: TipoOperario.PICKER },
  { nombre: 'Sofía Ramírez', tipo: TipoOperario.PICKER },
  { nombre: 'Diego Torres', tipo: TipoOperario.EMPACADOR },
  { nombre: 'Laura Benítez', tipo: TipoOperario.CONTROLADOR },
  { nombre: 'Carlos Medina', tipo: TipoOperario.REPARTIDOR },
  { nombre: 'Valentina Ríos', tipo: TipoOperario.REPARTIDOR },
  { nombre: 'Andrés Silva', tipo: TipoOperario.SUPERVISOR },
];

/** Inserts demo data the first time the database is empty (disable with SEED_DEMO=false). */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger(SeedService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly orders: OrdersService,
    @InjectRepository(Pedido) private readonly pedidos: Repository<Pedido>,
    @InjectRepository(Operario) private readonly operarios: Repository<Operario>,
  ) {}

  async onApplicationBootstrap() {
    if (this.config.get('SEED_DEMO', 'true') === 'false') return;

    if ((await this.operarios.count()) === 0) {
      await this.operarios.save(
        OPERATORS.map((o) => this.operarios.create({ ...o, pedidosAsignados: [] })),
      );
      this.log.log(`Seeded ${OPERATORS.length} operators`);
    }
    if ((await this.pedidos.count()) > 0) return;

    const demo = [
      { customer: 'Lucía Fernández', destination: 'Av. Santa Fe 2450, CABA', priority: Prioridad.EXPRESS, items: [{ name: 'Auriculares inalámbricos', quantity: 1 }], steps: 2 },
      { customer: 'Tomás Herrera', destination: 'San Martín 880, Rosario', priority: Prioridad.NORMAL, items: [{ name: 'Teclado mecánico', quantity: 1 }, { name: 'Mouse gamer', quantity: 1 }], steps: 4 },
      { customer: 'Camila Duarte', destination: 'Belgrano 120, Córdoba', priority: Prioridad.SAME_DAY, items: [{ name: 'Cargador USB-C', quantity: 3 }], steps: 6 },
      { customer: 'Julián Acosta', destination: 'Mitre 455, Mendoza', priority: Prioridad.URGENTE, items: [{ name: 'Monitor 27"', quantity: 1 }], steps: 1 },
      { customer: 'Paula Giménez', destination: 'Rivadavia 3100, CABA', priority: Prioridad.NORMAL, items: [{ name: 'Mochila notebook', quantity: 2 }], steps: 7 },
      { customer: 'Nicolás Vega', destination: 'Colón 77, Mar del Plata', priority: Prioridad.NORMAL, items: [{ name: 'Webcam HD', quantity: 1 }], steps: 0 },
    ];
    for (const d of demo) {
      const created = await this.orders.create({ ...d, fragile: d.items[0].name.includes('Monitor') });
      for (let i = 0; i < d.steps; i++) await this.orders.advance(created.id, { user: 'seed' });
    }
    // One order with an open incident, so the dashboard has something to show.
    const flagged = await this.orders.create({
      customer: 'Sebastián Luna',
      destination: 'Urquiza 900, Tucumán',
      priority: Prioridad.EXPRESS,
      items: [{ name: 'Tablet 10"', quantity: 1 }],
    });
    await this.orders.advance(flagged.id, { user: 'seed' });
    await this.orders.advance(flagged.id, { user: 'seed' });
    await this.orders.reportIncident(flagged.id, {
      type: TipoIncidencia.PRODUCTO_FALTANTE,
      description: 'Stock del producto no coincide con el sistema',
      priority: PrioridadIncidencia.ALTA,
      user: 'seed',
    });
    this.log.log(`Seeded ${demo.length + 1} demo orders`);
  }
}
