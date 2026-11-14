import { Server as SocketIOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import { WEBSOCKET_ROOMS } from '../events/constants';
import { initSocketHandlers } from '../socket';

export class WebSocketService {
  private io: SocketIOServer | null = null;

  init(server: HttpServer) {
    const defaultAllowedOrigins = [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:5175",
      "http://localhost:3000",
    ];
    const allowedOrigins = process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
      : defaultAllowedOrigins;

    this.io = new SocketIOServer(server, {
      cors: {
        origin: (origin, callback) => {
          // Allow internal/same-origin, mobile/curl, or whitelisted production origins
          if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== "production") {
            callback(null, true);
          } else {
            callback(new Error(`WebSocket CORS blocked for origin: ${origin}`));
          }
        },
        methods: ["GET", "POST"],
        credentials: true,
      }
    });

    initSocketHandlers(this.io);
    console.log("WebSocket Server initialized.");
  }

  getIO(): SocketIOServer {
    if (!this.io) {
      throw new Error("WebSocketService has not been initialized!");
    }
    return this.io;
  }

  // Publish event to a specific room (default: FACTORY room)
  publish(event: string, payload: any, room: string = WEBSOCKET_ROOMS.FACTORY) {
    if (!this.io) {
      console.warn("Attempting to publish event before WebSocket is initialized.");
      return;
    }
    this.io.to(room).emit(event, payload);
    console.log(`[WS] Published event: ${event} to room: ${room}`);
  }

  // Broadcast to everyone (regardless of room)
  broadcast(event: string, payload: any) {
    if (!this.io) return;
    this.io.emit(event, payload);
  }
}

export const websocketService = new WebSocketService();
