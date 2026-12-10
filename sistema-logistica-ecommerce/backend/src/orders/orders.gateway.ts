import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server } from 'socket.io';
import type { IOrder } from './order.interface';

@WebSocketGateway({ cors: { origin: true } })
export class OrdersGateway {
  @WebSocketServer()
  server: Server;

  emitQueue(queue: IOrder[]) {
    this.server.emit('queue_updated', queue);
  }

  emitAlert(message: string, order: IOrder) {
    this.server.emit('order_alert', { message, order });
  }
}
