import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Radio } from 'lucide-react';
import AppHeader from '@/components/AppHeader';
import AddContactModal from './AddContactModal';
import ContactListClient from './ContactListClient';
import SyncContactsButton from './SyncContactsButton';

export const dynamic = 'force-dynamic';

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    include: {
      _count: { select: { messages: true } },
      messages: { orderBy: { timestamp: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  });
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-700 font-sans">
      <AppHeader subtitle="Kontak" />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-slate-900">Kontak</h1>
          <div aria-label="Aksi kontak" className="flex flex-wrap items-center gap-2">
            <AddContactModal />
            <SyncContactsButton />
            <Link href="/contacts/broadcast" className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"><Radio className="h-4 w-4" aria-hidden="true" />Broadcast</Link>
          </div>
        </div>
        <ContactListClient contacts={contacts} />
      </main>
    </div>
  );
}
