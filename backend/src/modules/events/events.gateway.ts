import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

/**
 * Realtime push for the POS floor. Each socket joins a room named after its
 * restaurantId, so every cashier/waiter on the same tenant sees order & table
 * changes instantly — no manual refresh.
 *
 * Auth: the client passes its JWT in the handshake (`auth.token`). We verify
 * it to derive the tenant room. Invalid tokens are disconnected.
 */
@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class EventsGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(EventsGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers?.authorization as string)?.replace(
          'Bearer ',
          '',
        );
      const payload = this.jwt.verify<JwtPayload>(token, {
        secret: this.config.get<string>('jwt.secret'),
      });
      if (payload.restaurantId) {
        void client.join(`restaurant:${payload.restaurantId}`);
      }
    } catch {
      this.logger.warn('Socket auth failed — disconnecting');
      client.disconnect(true);
    }
  }

  /** Notify a tenant that its orders changed (created/paid/cancelled/updated). */
  emitOrdersChanged(restaurantId: string, meta?: Record<string, unknown>) {
    this.server
      .to(`restaurant:${restaurantId}`)
      .emit('orders:changed', { at: Date.now(), ...meta });
  }

  /** Notify a tenant that table statuses changed. */
  emitTablesChanged(restaurantId: string, meta?: Record<string, unknown>) {
    this.server
      .to(`restaurant:${restaurantId}`)
      .emit('tables:changed', { at: Date.now(), ...meta });
  }
}
