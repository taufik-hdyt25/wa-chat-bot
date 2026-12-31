"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserRoundPlus, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { normalizeChatPhone } from '@/lib/chat-composer';
import { addContact } from './actions';

export default function AddContactModal() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    try { normalizeChatPhone(data.get('phoneNumber')); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Nomor tidak valid.'); return; }
    setPending(true);
    try {
      const contact = await addContact(data);
      setOpen(false);
      router.refresh();
      router.push(`/contacts/${contact.id}`);
    } catch { toast.error('Kontak belum berhasil ditambahkan. Periksa nomor dan koneksi.'); }
    finally { setPending(false); }
  }
  return (
    <Dialog open={open} onOpenChange={value => { if (!pending) setOpen(value); }}>
      <DialogTrigger render={<Button className="min-h-12 w-full self-start rounded-xl bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700 sm:w-auto sm:px-4" />}>
        <UserRoundPlus className="h-4 w-4 shrink-0" aria-hidden="true" />Tambah kontak
      </DialogTrigger>
      <DialogContent className="rounded-2xl bg-white text-slate-900 sm:max-w-md">
        <DialogHeader><DialogTitle>Tambah kontak</DialogTitle><DialogDescription>Simpan nomor WhatsApp untuk mulai percakapan. Nomor yang sudah tersimpan akan langsung dibuka.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-5 pt-2">
          <div className="space-y-2"><label htmlFor="add-contact-name" className="block text-sm font-semibold text-slate-700">Nama <span className="font-normal text-slate-400">(opsional)</span></label><Input id="add-contact-name" name="name" maxLength={100} autoComplete="name" placeholder="Nama kontak" disabled={pending} className="h-12 rounded-xl bg-slate-50 text-base" /></div>
          <div className="space-y-2"><label htmlFor="add-contact-phone" className="block text-sm font-semibold text-slate-700">Nomor WhatsApp</label><Input id="add-contact-phone" name="phoneNumber" type="tel" inputMode="tel" autoComplete="tel" placeholder="08… atau 628…" required maxLength={30} disabled={pending} aria-describedby="add-contact-phone-help" className="h-12 rounded-xl bg-slate-50 text-base" /><p id="add-contact-phone-help" className="text-sm leading-6 text-slate-500">Awalan 08 otomatis diubah menjadi 628. Auto Reply kontak baru tetap OFF.</p></div>
          <DialogFooter className="mt-2"><Button type="button" variant="ghost" disabled={pending} onClick={() => setOpen(false)} className="min-h-11 rounded-xl">Batal</Button><Button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700">{pending && <LoaderCircle className="h-4 w-4 animate-spin" />}{pending ? 'Menyimpan…' : 'Simpan kontak'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
