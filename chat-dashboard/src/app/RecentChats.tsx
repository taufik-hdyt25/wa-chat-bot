'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, MessageCircle } from 'lucide-react';
import MessageStatus from '@/components/MessageStatus';
import DeleteChatButton from './DeleteChatButton';

export type RecentChat = {
  id: number; name: string | null; phoneNumber: string; profilePictureUrl: string | null;
  preview: string; direction: string; timestamp: string; waStatus: number | null;
  unreadCount: number; markedUnread: boolean;
};

export default function RecentChats({ chats }: { chats: RecentChat[] }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLocaleLowerCase('id');
  const filtered = chats.filter(chat => `${chat.name || ''} ${chat.phoneNumber} ${chat.preview}`.toLocaleLowerCase('id').includes(query));
  return (
    <section aria-label="Daftar chat terbaru" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-3 sm:p-4">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input aria-label="Cari chat" placeholder="Cari nama, nomor, atau pesan" value={search} onChange={event => setSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" />
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="px-6 py-16 text-center text-slate-500">
          <MessageCircle className="mx-auto mb-4 h-10 w-10 text-emerald-400" aria-hidden="true" />
          <p className="font-semibold text-slate-800">{query ? 'Chat tidak ditemukan' : 'Belum ada percakapan'}</p>
          <p className="mt-2 text-sm">{query ? 'Coba nama atau nomor yang lain.' : 'Klik Chat baru untuk mulai mengirim pesan.'}</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {filtered.map(chat => (
            <li key={chat.id} data-chat-id={chat.id} className="flex min-w-0 items-center">
              <Link href={`/contacts/${chat.id}`} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-4 transition hover:bg-emerald-50/60 focus-visible:bg-emerald-50 sm:gap-4 sm:px-5">
                {chat.profilePictureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={chat.profilePictureUrl} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                ) : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">{(chat.name || chat.phoneNumber).charAt(0).toUpperCase()}</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className={`truncate text-sm sm:text-base ${chat.unreadCount > 0 || chat.markedUnread ? 'font-extrabold text-slate-950' : 'font-bold text-slate-900'}`}>{chat.name || chat.phoneNumber}</h2>
                    <time dateTime={chat.timestamp} className="shrink-0 text-[10px] text-slate-400 sm:text-xs">{new Date(chat.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
                  </div>
                  <div className="mt-1 flex min-w-0 items-center gap-1 text-sm text-slate-500">
                    {chat.direction === 'outgoing' && <MessageStatus status={chat.waStatus} />}
                    <p className="min-w-0 flex-1 truncate">{chat.direction === 'outgoing' ? 'Anda: ' : ''}{chat.preview}</p>
                    {(chat.unreadCount > 0 || chat.markedUnread) && <span aria-label={chat.unreadCount > 0 ? `${chat.unreadCount} pesan belum dibaca` : 'Ditandai belum dibaca di WhatsApp'} className="ml-1 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">{chat.unreadCount > 0 ? chat.unreadCount > 99 ? '99+' : chat.unreadCount : <span aria-hidden="true">•</span>}</span>}
                  </div>
                </div>
              </Link>
              <DeleteChatButton contactId={chat.id} name={chat.name || chat.phoneNumber} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
