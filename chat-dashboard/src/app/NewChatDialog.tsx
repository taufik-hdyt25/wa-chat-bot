'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MessageCirclePlus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { addContact } from './contacts/actions';
import { normalizeChatPhone } from '@/lib/chat-composer';

type Contact = { id: number; name: string | null; phoneNumber: string };

export default function NewChatDialog({ contacts }: { contacts: Contact[] }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const query = search.trim().toLowerCase();
  const filtered = contacts.filter(contact => `${contact.name || ''} ${contact.phoneNumber}`.toLowerCase().includes(query)).slice(0, 50);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    try {
      normalizeChatPhone(data.get('phoneNumber'));
      const contact = await addContact(data);
      setOpen(false);
      router.push(`/contacts/${contact.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Tidak dapat membuka chat.');
    } finally { setPending(false); }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="shrink-0 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700" />}>
        <MessageCirclePlus className="h-4 w-4" aria-hidden="true" />Chat baru
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>Mulai chat</DialogTitle><DialogDescription>Pilih kontak atau masukkan nomor WhatsApp.</DialogDescription></DialogHeader>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
          <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <input aria-label="Cari kontak" value={search} onChange={event => setSearch(event.target.value)} placeholder="Cari kontak" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" />
        </label>
        <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-100">
          {filtered.length ? filtered.map(contact => <Link key={contact.id} href={`/contacts/${contact.id}`} onClick={() => setOpen(false)} className="block border-b border-slate-100 px-3 py-3 last:border-0 hover:bg-emerald-50"><p className="truncate text-sm font-semibold">{contact.name || contact.phoneNumber}</p><p className="truncate text-xs text-slate-500">{contact.phoneNumber}</p></Link>) : <p className="p-4 text-sm text-slate-500">Kontak tidak ditemukan. Mulai dengan nomor baru di bawah.</p>}
        </div>
        <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-4">
          <p className="text-sm font-semibold">Chat ke nomor WhatsApp</p>
          <div><label htmlFor="new-chat-name" className="mb-1 block text-xs text-slate-500">Nama (opsional)</label><Input id="new-chat-name" name="name" maxLength={100} placeholder="Nama kontak" /></div>
          <div><label htmlFor="new-chat-phone" className="mb-1 block text-xs text-slate-500">Nomor WhatsApp</label><Input id="new-chat-phone" name="phoneNumber" type="tel" required maxLength={30} placeholder="08… atau 628…" /></div>
          <p className="text-xs text-slate-500">Nomor 08 otomatis diubah ke 628. Kontak yang sudah ada langsung dibuka.</p>
          <Button type="submit" disabled={pending} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">{pending ? 'Membuka…' : 'Buka chat'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
