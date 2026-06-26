import { IncomingMessage } from 'http';
import url from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'zentask_fallback_secret_key_123456';

export interface AuthenticatedWebSocket extends WebSocket {
  userId?: number;
}

let wss: WebSocketServer | null = null;

export function initWebSocketServer(server: any) {
  wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request: IncomingMessage, socket: any, head: any) => {
    const parsedUrl = url.parse(request.url || '', true);
    const token = parsedUrl.query.token as string;

    if (!token) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
      wss?.handleUpgrade(request, socket, head, (ws) => {
        (ws as AuthenticatedWebSocket).userId = decoded.id;
        wss?.emit('connection', ws, request);
      });
    } catch (err) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
    }
  });

  wss.on('connection', (ws: AuthenticatedWebSocket) => {
    // Keep alive connection
    ws.on('ping', () => ws.pong());
  });

  return wss;
}

export function broadcastToUser(userId: number, payload: { event: string; data: any }) {
  if (!wss) return;
  const messageStr = JSON.stringify(payload);
  wss.clients.forEach((client: AuthenticatedWebSocket) => {
    if (client.readyState === WebSocket.OPEN && client.userId === userId) {
      client.send(messageStr);
    }
  });
}
