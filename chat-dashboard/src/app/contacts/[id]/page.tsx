import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft } from 'lucide-react';
import EditSettingsModal from "./EditSettingsModal";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';
import ScrollToBottom from "./ScrollToBottom";
import ChatInput from "./ChatInput";
import AutoRefresh from "./AutoRefresh";

export const dynamic = "force-dynamic";

async function deleteMessage(formData: FormData) {
  "use server";
  const msgId = parseInt(formData.get("messageId") as string);
  const cId = formData.get("contactId") as string;
  await prisma.aIDraft.deleteMany({ where: { incomingMessageId: msgId } });
  await prisma.message.delete({ where: { id: msgId } });
  revalidatePath(`/contacts/${cId}`);
}

async function deleteMemoryAction(formData: FormData) {
  "use server";
  const memId = parseInt(formData.get("memoryId") as string);
  const cId = formData.get("contactId") as string;
  await prisma.memory.delete({ where: { id: memId } });
  revalidatePath(`/contacts/${cId}`);
}

async function sendMessage(payloadReq: {
  message: string;
  contactId: number;
  mediaData?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
}) {
  "use server";
  if (!isValidSession((await cookies()).get(AUTH_COOKIE_NAME)?.value)) return { error: 'Unauthorized' };
  const msgText = payloadReq.message;
  const cId = payloadReq.contactId;
  const mediaData = payloadReq.mediaData || null;
  const mediaMimeType = payloadReq.mediaMimeType || null;
  const mediaFileName = payloadReq.mediaFileName || null;

  if (!Number.isSafeInteger(cId) || cId <= 0 || typeof msgText !== "string" || msgText.length > 10000 || (!msgText.trim() && !mediaData)) {
    return { error: "Pesan atau kontak tidak valid." };
  }

  try {
    const payload: { message: string; contactIds: number[]; media?: { data: string; mimetype: string | null; fileName: string | null } } = {
      message: msgText,
      contactIds: [cId]
    };

    if (mediaData) {
      payload.media = {
        data: mediaData,
        mimetype: mediaMimeType,
        fileName: mediaFileName
      };
    }

    const botApiUrl = process.env.BOT_API_URL || "http://localhost:3001";
    const res = await fetch(`${botApiUrl}/broadcast`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25000),
    });
    const result = await res.json();
    if (!res.ok || result.success !== true || result.sentCount !== 1) {
      return { error: result.error || "Pesan gagal terkirim. Periksa koneksi WhatsApp." };
    }
  } catch (e) {
    console.error("Failed to send message:", e);
    return { error: "Pengiriman gagal atau melewati batas waktu. Periksa koneksi dan riwayat sebelum mencoba lagi." };
  }
  revalidatePath(`/contacts/${cId}`);
  return { success: true };
}

export default async function ContactDetail({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const contactId = parseInt(resolvedParams.id);

  if (isNaN(contactId)) {
    notFound();
  }

  const contact = await prisma.contact.findUnique({
    where: { id: contactId },
    include: {
      messages: {
        orderBy: { timestamp: "asc" },
      },
      memories: true,
    },
  });

  if (!contact) {
    notFound();
  }

  // Actions moved outside to prevent 409 action signature mismatch errors

  return (
    <div className="min-h-screen bg-[#f3f5f2] text-slate-700 font-sans flex flex-col">
      <AutoRefresh contactId={contact.id} />
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Link href="/" aria-label="Kembali ke chat" title="Kembali ke chat" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-500">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          {contact.profilePictureUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contact.profilePictureUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
          ) : (
            <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
              {(contact.name || contact.phoneNumber).charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold leading-6 text-slate-900 sm:text-base">{contact.name || contact.phoneNumber}</h1>
            <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-500 sm:text-xs">
              <span className="truncate">{contact.phoneNumber}</span>
              <span aria-hidden="true">·</span>
              <span className={`shrink-0 ${contact.aiMode === 'manual' ? 'text-slate-400' : 'text-emerald-700'}`}>{contact.aiMode === 'manual' ? 'AI nonaktif' : 'Balasan AI'}</span>
            </p>
          </div>
          <EditSettingsModal contact={contact} />
        </div>
      </header>

      {/* Chat Interface */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex flex-col">
        {/* Memories / Context Panel (Optional but good for AI context) */}
        {contact.memories.length > 0 && (
          <div className="mb-8 bg-blue-50 border border-blue-200 rounded-sm p-4 flex gap-4 items-start">
            <div className="mt-1">
              <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-blue-600 mb-2">AI Memories for this Contact:</h4>
              <ul className="text-sm text-blue-200/70 space-y-2 list-disc list-inside">
                {contact.memories.map(m => (
                  <li key={m.id} className="flex items-center gap-2 group">
                    <span>{m.content}</span>
                    <form action={deleteMemoryAction}>
                      <input type="hidden" name="memoryId" value={m.id} />
                      <input type="hidden" name="contactId" value={contact.id} />
                      <button type="submit" className="opacity-0 group-hover:opacity-100 text-blue-600 hover:text-red-600 transition" title="Hapus memori">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 space-y-6">
          {contact.messages.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              Belum ada pesan dengan kontak ini.
            </div>
          ) : (
            contact.messages.map((msg) => {
              const isMe = msg.direction === "outgoing";
              return (
                <div key={msg.id} className={`flex flex-col group ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-4 sm:px-5 py-3 shadow-sm relative ${
                    isMe 
                      ? 'bg-emerald-100 text-slate-900 rounded-br-md'
                      : 'bg-white text-slate-700 border border-slate-200/70 rounded-bl-md'
                  }`}>
                    <p className="text-[14px] sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words">{msg.message}</p>
                    
                    {/* Delete button (shows on hover) */}
                    <div className={`absolute top-1/2 -translate-y-1/2 ${isMe ? 'left-[-40px]' : 'right-[-40px]'} opacity-0 group-hover:opacity-100 transition-opacity`}>
                      <form action={deleteMessage}>
                        <input type="hidden" name="messageId" value={msg.id} />
                        <input type="hidden" name="contactId" value={contact.id} />
                        <button type="submit" className="p-2 text-slate-500 hover:text-red-600 bg-white border-slate-200 rounded-sm" title="Hapus pesan ini">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </form>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 px-1">
                    {msg.timestamp.toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                  </span>
                </div>
              );
            })
          )}
          <ScrollToBottom />
        </div>
      </main>
      
      {/* Chat Input */}
      <ChatInput contactId={contact.id} sendMessageAction={sendMessage} />
    </div>
  );
}
