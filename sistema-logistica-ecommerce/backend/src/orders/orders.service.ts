import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { IOrder, OrderStatus, ScanAction } from './order.interface';
import { OrdersGateway } from './orders.gateway';

const ACTION_STATUS: Record<ScanAction, OrderStatus> = {
  CARGA: 'LISTO_PARA_DESPACHO',
  DESCARGA: 'ENTREGADO',
  INCIDENCIA: 'INCIDENCIA',
};

@Injectable()
export class OrdersService {
  private readonly orders = new Map<string, IOrder>();

  constructor(private readonly gateway: OrdersGateway) {}

  getQueue(): IOrder[] {
    return [...this.orders.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  create(customer: string, itemsCount: number): IOrder {
    if (!customer?.trim()) {
      throw new BadRequestException('El cliente es obligatorio');
    }
    if (!Number.isInteger(itemsCount) || itemsCount < 1) {
      throw new BadRequestException('itemsCount debe ser un entero mayor a 0');
    }
    const order: IOrder = {
      id: `QR-${randomBytes(2).toString('hex').toUpperCase()}`,
      customer: customer.trim(),
      itemsCount,
      status: 'PREPARANDO',
      updatedAt: new Date().toISOString(),
    };
    this.orders.set(order.id, order);
    this.gateway.emitQueue(this.getQueue());
    return order;
  }

  scan(id: string, action: ScanAction): IOrder {
    const status = ACTION_STATUS[action];
    if (!status) {
      throw new BadRequestException(`Acción inválida: ${String(action)}`);
    }
    const order = this.orders.get(id);
    if (!order) {
      throw new NotFoundException(`Pedido ${id} no encontrado`);
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    this.gateway.emitQueue(this.getQueue());
    if (action === 'INCIDENCIA') {
      this.gateway.emitAlert(`Incidencia reportada en el pedido ${order.id}`, order);
    }
    return order;
  }
}
