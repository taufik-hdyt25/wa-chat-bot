import { prisma } from '@/lib/prisma';
import AppHeader from '@/components/AppHeader';
import AddContactModal from './AddContactModal';
import ContactListClient from './ContactListClient';
import SyncContactsButton from './SyncContactsButton';

export const dynamic = 'force-dynamic';

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    select: { id: true, name: true, phoneNumber: true, profilePictureUrl: true },
    orderBy: [{ name: 'asc' }, { phoneNumber: 'asc' }, { id: 'asc' }],
  });
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-700">
      <AppHeader subtitle="Kontak" />
      <main className="mx-auto w-full max-w-4xl px-3 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 px-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Buku kontak</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Kontak</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Kelola nomor tersimpan atau sinkronkan kontak dari WhatsApp.</p>
        </div>
        <div aria-label="Aksi kontak" className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:gap-3">
          <AddContactModal />
          <SyncContactsButton />
        </div>
        <ContactListClient contacts={contacts} />
      </main>
    </div>
  );
}
