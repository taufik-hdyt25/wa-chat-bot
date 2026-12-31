import { prisma } from '@/lib/prisma';
import AppHeader from '@/components/AppHeader';
import MarkChatRead from './MarkChatRead';
import ContactAutoReply from './ContactAutoReply';
import { readAiConfig } from '@/lib/ai-config';
import { getChatPage } from '@/lib/chat-history';
import EditSettingsModal from './EditSettingsModal';
import { notFound } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';
import ChatInput from './ChatInput';
import AutoRefresh from './AutoRefresh';
import ChatTimeline from './ChatTimeline';

export const dynamic = 'force-dynamic';

async function requireSession() {
  if (!isValidSession((await cookies()).get(AUTH_COOKIE_NAME)?.value)) throw new Error('Unauthorized');
}

async function deleteMessage(data: FormData) {
  'use server';
  await requireSession();
  const id = Number(data.get('messageId'));
  const contactId = Number(data.get('contactId'));
  if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(contactId) || contactId <= 0) throw new Error('Invalid message');
  const message = await prisma.message.findFirst({ where: { id, contactId }, select: { id: true } });
  if (!message) throw new Error('Message not found');
  await prisma.$transaction([
    prisma.aIDraft.deleteMany({ where: { incomingMessageId: id } }),
    prisma.message.delete({ where: { id } }),
  ]);
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath('/');
}

async function deleteMemoryAction(data: FormData) {
  'use server';
  await requireSession();
  const id = Number(data.get('memoryId'));
  const contactId = Number(data.get('contactId'));
  if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(contactId) || contactId <= 0) throw new Error('Invalid memory');
  await prisma.memory.deleteMany({ where: { id, contactId } });
  revalidatePath(`/contacts/${contactId}`);
}

async function sendMessage(payloadReq: {
  message: string; contactId: number; mediaData?: string; mediaMimeType?: string; mediaFileName?: string;
}) {
  'use server';
  await requireSession();
  const { message, contactId, mediaData, mediaMimeType, mediaFileName } = payloadReq;
  if (!Number.isSafeInteger(contactId) || contactId <= 0 || typeof message !== 'string' || message.length > 10000 || (!message.trim() && !mediaData)) {
    return { error: 'Pesan atau kontak tidak valid.' };
  }
  try {
    const payload = { message, contactIds: [contactId], ...(mediaData ? { media: { data: mediaData, mimetype: mediaMimeType, fileName: mediaFileName } } : {}) };
    const res = await fetch(`${process.env.BOT_API_URL || 'http://localhost:3001'}/broadcast`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(25000),
    });
    const result = await res.json();
    if (!res.ok || result.success !== true || result.sentCount !== 1) return { error: result.error || 'Pesan gagal terkirim. Periksa koneksi WhatsApp.' };
  } catch {
    return { error: 'Pengiriman gagal atau melewati batas waktu. Periksa koneksi dan riwayat sebelum mencoba lagi.' };
  }
  revalidatePath(`/contacts/${contactId}`);
  return { success: true };
}

export default async function ContactDetail({ params }: { params: Promise<{ id: string }> }) {
  const contactId = Number((await params).id);
  if (!Number.isSafeInteger(contactId) || contactId <= 0) notFound();
  const contact = await prisma.contact.findUnique({ where: { id: contactId }, include: { memories: true } });
  if (!contact) notFound();
  const [initialPage, latestUnread] = await Promise.all([
    getChatPage(contactId),
    prisma.message.findFirst({ where: { contactId, direction: 'incoming', isRead: false, waMessageId: { not: null } }, orderBy: { id: 'desc' }, select: { id: true } }),
  ]);
  const aiConfig = readAiConfig();
  const unreadKey = contact.unreadCount > 0 || contact.waMarkedUnread || latestUnread
    ? `${contact.id}:${latestUnread?.id || 0}:${contact.unreadCount}:${contact.waMarkedUnread}` : null;

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-[#f3f5f2] font-sans text-slate-700 [&>header]:shrink-0">
      <AutoRefresh contactId={contact.id} />
      <MarkChatRead contactId={contact.id} unreadKey={unreadKey} />
      <AppHeader title={contact.name || contact.phoneNumber} heading backHref="/"
        avatar={contact.profilePictureUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={contact.profilePictureUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
        ) : <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">{(contact.name || contact.phoneNumber).charAt(0).toUpperCase()}</div>}
        subtitle={<div><p className="truncate leading-4" title={contact.phoneNumber}>{contact.phoneNumber}</p><ContactAutoReply contactId={contact.id} enabled={contact.autoReplyOptIn && (contact.aiMode === 'auto_reply' || contact.aiMode === 'suggest_reply')} globalEnabled={aiConfig.autoReplyEnabled} /></div>}
        actions={<EditSettingsModal contact={contact} />} />
      <ChatTimeline key={contact.id} contactId={contact.id} initialPage={initialPage} deleteMessageAction={deleteMessage}>
        {contact.memories.length > 0 && <details className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900"><summary className="cursor-pointer font-semibold">Konteks AI ({contact.memories.length})</summary><ul className="mt-3 space-y-2">{contact.memories.map(memory => <li key={memory.id} className="flex min-w-0 items-start gap-2"><span className="min-w-0 flex-1 break-words">{memory.content}</span><form action={deleteMemoryAction}><input type="hidden" name="memoryId" value={memory.id} /><input type="hidden" name="contactId" value={contact.id} /><button type="submit" title="Hapus memori" className="min-h-8 px-2 text-xs text-slate-500 hover:text-rose-600">Hapus</button></form></li>)}</ul></details>}
      </ChatTimeline>
      <div className="shrink-0"><ChatInput contactId={contact.id} sendMessageAction={sendMessage} /></div>
    </div>
  );
}
