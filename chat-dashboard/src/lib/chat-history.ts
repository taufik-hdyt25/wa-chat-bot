import 'server-only';
import { prisma } from '@/lib/prisma';
import { CHAT_PAGE_SIZE, encodeMessageCursor, type ChatPage, type MessageCursor } from './chat-pagination';

export async function getChatPage(contactId: number, before?: MessageCursor): Promise<ChatPage> {
  const rows = await prisma.message.findMany({
    where: { contactId, ...(before ? { OR: [
      { timestamp: { lt: new Date(before.timestamp) } },
      { timestamp: new Date(before.timestamp), id: { lt: before.id } },
    ] } : {}) },
    orderBy: [{ timestamp: 'desc' }, { id: 'desc' }], take: CHAT_PAGE_SIZE + 1,
    select: { id: true, message: true, direction: true, timestamp: true, waStatus: true },
  });
  const hasMore = rows.length > CHAT_PAGE_SIZE;
  const messages = rows.slice(0, CHAT_PAGE_SIZE).reverse().map(message => ({ ...message, timestamp: message.timestamp.toISOString() }));
  return { messages, nextCursor: hasMore && messages[0] ? encodeMessageCursor(messages[0]) : null };
}
