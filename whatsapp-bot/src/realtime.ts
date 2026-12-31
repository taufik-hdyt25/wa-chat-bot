import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

export type ConnectionEvent = { type: 'connection'; connected: boolean; qr: string | null };
export type MessageEvent = { type: 'message'; contactId: number; id: number; direction: string };
type Client = WebSocket & { contactId: number; alive: boolean; connectedAt: number };

export function verifyTicket(ticket: string, secret: string, now = Date.now()): number | null {
  if (!secret || ticket.length > 1024) return null;
  const [payload, signature, extra] = ticket.split('.');
  if (!payload || !signature || extra || !/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]{43}$/.test(signature)) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const seconds = Math.floor(now / 1000);
    return ((Number.isSafeInteger(data.contactId) && data.contactId > 0) || (data.contactId === 0 && data.scope === 'inbox') || (data.contactId === -1 && data.scope === 'connection'))
      && Number.isSafeInteger(data.exp) && data.exp > seconds && data.exp <= seconds + 60
      ? data.contactId : null;
  } catch { return null; }
}

export function attachRealtime(server: Server, secret: string, getConnection?: () => Omit<ConnectionEvent, 'type'>) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024,
    handleProtocols: protocols => protocols.has('wa-contact-v1') ? 'wa-contact-v1' : false });

  server.on('upgrade', (req, socket, head) => {
    const reject = (status: string) => { socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`); };
    if (req.url !== '/ws/contacts') return reject('404 Not Found');
    let sameOrigin = false;
    try { sameOrigin = new URL(req.headers.origin || '').host === req.headers.host; } catch { /* deny */ }
    if (!sameOrigin) return reject('403 Forbidden');
    const protocols = (req.headers['sec-websocket-protocol'] || '').split(',').map(s => s.trim());
    const ticket = protocols.find(s => s.startsWith('ticket.'))?.slice(7) || '';
    const contactId = verifyTicket(ticket, secret);
    if (contactId === null || !protocols.includes('wa-contact-v1')) return reject('401 Unauthorized');
    if (wss.clients.size >= 200) return reject('503 Service Unavailable');
    wss.handleUpgrade(req, socket, head, ws => {
      const client = ws as Client;
      client.contactId = contactId;
      client.alive = true;
      client.connectedAt = Date.now();
      client.on('error', () => client.terminate());
      client.on('pong', () => { client.alive = true; });
      client.on('message', () => client.close(1008, 'Read-only connection'));
      client.send(JSON.stringify({ type: 'ready' }));
      if (contactId === -1 && getConnection) client.send(JSON.stringify({ type: 'connection', ...getConnection() }));
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      const client = ws as Client;
      if (!client.alive || Date.now() - client.connectedAt > 30 * 60 * 1000) { client.terminate(); continue; }
      client.alive = false;
      client.ping();
    }
  }, 25000);
  heartbeat.unref();
  wss.on('close', () => clearInterval(heartbeat));

  return {
    publish(event: MessageEvent | ConnectionEvent | { type: 'chat'; contactId: number } | { type: 'reset' }) {
      const payload = JSON.stringify(event);
      for (const ws of wss.clients) {
        const client = ws as Client;
        const matches = event.type === 'connection' ? client.contactId === -1
          : client.contactId !== -1 && (event.type === 'reset' || client.contactId === 0 || client.contactId === event.contactId);
        if (client.readyState === WebSocket.OPEN && matches) {
          if (client.bufferedAmount > 65536) client.terminate();
          else client.send(payload);
        }
      }
    },
    close() { for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
