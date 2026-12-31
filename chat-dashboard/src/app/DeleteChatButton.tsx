'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { deleteChat } from './chat-actions';

export default function DeleteChatButton({ contactId, name }: { contactId: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  async function remove() {
    if (pending) return;
    setPending(true);
    try {
      const result = await deleteChat(contactId);
      if (result.error) { toast.error(result.error); return; }
      setOpen(false);
      toast.success('Riwayat chat di dashboard dihapus.');
      router.refresh();
    } catch { toast.error('Chat belum berhasil dihapus.'); }
    finally { setPending(false); }
  }
  return (
    <Dialog open={open} onOpenChange={value => { if (!pending) setOpen(value); }}>
      <DialogTrigger render={<Button variant="ghost" size="icon" aria-label={`Hapus chat ${name}`} title="Hapus chat" className="mr-2 h-10 w-10 shrink-0 rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600" />}><Trash2 className="h-4 w-4" aria-hidden="true" /></DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-sm">
        <DialogHeader><DialogTitle>Hapus chat?</DialogTitle><DialogDescription>Riwayat chat dengan {name} akan dihapus dari dashboard. Kontak, pengaturan AI, dan pesan di aplikasi WhatsApp tetap tersimpan. Tindakan ini tidak dapat dibatalkan.</DialogDescription></DialogHeader>
        <DialogFooter className="gap-2"><Button variant="ghost" disabled={pending} onClick={() => setOpen(false)}>Batal</Button><Button variant="destructive" disabled={pending} onClick={remove}>{pending && <LoaderCircle className="h-4 w-4 animate-spin" />}Hapus chat</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
