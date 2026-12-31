export const CHAT_PAGE_SIZE = 30;
export type ChatMessage = { id: number; message: string; direction: string; timestamp: string; waStatus: number | null };
export type ChatPage = { messages: ChatMessage[]; nextCursor: string | null };
export type MessageCursor = { id: number; timestamp: string };

export function encodeMessageCursor(message: MessageCursor): string {
  return Buffer.from(JSON.stringify({ id: message.id, timestamp: message.timestamp })).toString('base64url');
}
export function decodeMessageCursor(value: string): MessageCursor {
  if (!value || value.length > 256 || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid cursor');
  const cursor = JSON.parse(Buffer.from(value, 'base64url').toString());
  if (!Number.isSafeInteger(cursor?.id) || cursor.id <= 0 || typeof cursor.timestamp !== 'string'
    || !Number.isFinite(Date.parse(cursor.timestamp)) || new Date(cursor.timestamp).toISOString() !== cursor.timestamp) throw new Error('Invalid cursor');
  return { id: cursor.id, timestamp: cursor.timestamp };
}
export function mergeMessages(...pages: ChatMessage[][]): ChatMessage[] {
  return [...new Map(pages.flat().map(message => [message.id, message])).values()]
    .sort((a,b) => a.timestamp.localeCompare(b.timestamp) || a.id - b.id);
}
export function reconcileLatest(existing: ChatMessage[], previous: ChatMessage[], latest: ChatMessage[]) {
  if (!latest.length) return [];
  const cutoff = latest[0];
  const previousIds = new Set(previous.map(message => message.id));
  const latestIds = new Set(latest.map(message => message.id));
  return mergeMessages(existing.filter(message => {
    if (!previousIds.has(message.id) || latestIds.has(message.id)) return true;
    return message.timestamp < cutoff.timestamp || (message.timestamp === cutoff.timestamp && message.id < cutoff.id);
  }), latest);
}
