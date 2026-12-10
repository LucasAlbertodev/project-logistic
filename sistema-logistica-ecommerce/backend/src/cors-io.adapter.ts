import { IoAdapter } from '@nestjs/platform-socket.io';
import type { ServerOptions } from 'socket.io';

/**
 * Socket.IO creates one server per port, shared by every gateway, so CORS must be
 * set here instead of on each @WebSocketGateway (only the first one would win).
 */
export class CorsIoAdapter extends IoAdapter {
  createIOServer(port: number, options?: ServerOptions) {
    return super.createIOServer(port, { ...options, cors: { origin: true } });
  }
}
