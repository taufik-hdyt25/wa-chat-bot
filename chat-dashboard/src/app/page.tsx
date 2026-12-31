import AppHeader from '@/components/AppHeader';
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
      id: true, name: true, phoneNumber: true, profilePictureUrl: true, unreadCount: true, waMarkedUnread: true,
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
      timestamp: message.timestamp.toISOString(), waStatus: message.waStatus,
      unreadCount: contact.unreadCount, markedUnread: contact.waMarkedUnread,
    }] : [];
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <AutoRefresh contactId={0} />
      <AppHeader subtitle="Chat" />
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
