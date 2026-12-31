import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import AutoRefresh from './contacts/[id]/AutoRefresh';
import RecentChats from './RecentChats';
import NewChatDialog from './NewChatDialog';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [latest, contacts] = await Promise.all([
    prisma.message.groupBy({
      by: ['contactId'], _max: { timestamp: true, id: true },
      orderBy: [{ _max: { timestamp: 'desc' } }, { _max: { id: 'desc' } }],
    }),
    prisma.contact.findMany({
      select: { id: true, name: true, phoneNumber: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    }),
  ]);
  const active = latest.length ? await prisma.contact.findMany({
    where: { id: { in: latest.map(row => row.contactId) } },
    select: {
      id: true, name: true, phoneNumber: true, profilePictureUrl: true,
      messages: { orderBy: [{ timestamp: 'desc' }, { id: 'desc' }], take: 1 },
    },
  }) : [];
  const byId = new Map(active.map(contact => [contact.id, contact]));
  const chats = latest.flatMap(row => {
    const contact = byId.get(row.contactId);
    const message = contact?.messages[0];
    return contact && message ? [{
      id: contact.id, name: contact.name, phoneNumber: contact.phoneNumber,
      profilePictureUrl: contact.profilePictureUrl,
      preview: message.message.slice(0, 180), direction: message.direction,
      timestamp: message.timestamp.toISOString(),
    }] : [];
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <AutoRefresh contactId={0} />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 font-extrabold text-slate-950">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-sm text-white">TH</span>
            TH Bot
          </Link>
          <nav aria-label="Navigasi utama" className="flex flex-wrap gap-4 text-xs font-semibold sm:text-sm">
            <Link href="/" aria-current="page" className="text-emerald-700">Chat</Link>
            <Link href="/contacts">Kontak</Link>
            <Link href="/logs">Logs</Link>
            <Link href="/settings">Pengaturan</Link>
            <a href="/api/auth/logout" className="text-rose-600">Keluar</a>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 flex items-center justify-between gap-3 px-1">
          <div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Chat terbaru</h1><p className="mt-1 text-sm text-slate-500">Percakapan terakhir, langsung di sini.</p></div>
          <NewChatDialog contacts={contacts} />
        </div>
        <RecentChats chats={chats} />
      </main>
    </div>
  );
}
