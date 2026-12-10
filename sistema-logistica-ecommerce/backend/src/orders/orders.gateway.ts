import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server } from 'socket.io';
import type { OrderStats, OrderView } from './order.view';

@WebSocketGateway({ cors: { origin: true } })
export class OrdersGateway {
  @WebSocketServer()
  server: Server;

  emitQueue(queue: OrderView[]) {
    this.server.emit('queue_updated', queue);
  }

  emitStats(stats: OrderStats) {
    this.server.emit('stats_updated', stats);
  }

  emitAlert(message: string, order: OrderView) {
    this.server.emit('order_alert', { message, order });
  }
}
