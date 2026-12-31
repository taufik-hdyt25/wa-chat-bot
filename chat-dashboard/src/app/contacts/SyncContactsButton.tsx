"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SyncContactsButton() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  async function syncContacts() {
    if (syncing) return;
    setSyncing(true); setFeedback(null);
    try {
      const response = await fetch('/api/sync-contacts', { method: 'POST', signal: AbortSignal.timeout(20000) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Gagal meminta sinkronisasi. Periksa koneksi WhatsApp.');
      setFeedback({ error: false, text: 'Permintaan sinkronisasi dikirim. Kontak diperbarui dari data yang tersedia di WhatsApp.' });
      router.refresh();
    } catch (error) {
      setFeedback({ error: true, text: error instanceof Error ? error.message : 'Sinkronisasi belum berhasil. Coba lagi saat koneksi stabil.' });
    } finally { setSyncing(false); }
  }
  return (
    <div className="min-w-0 sm:max-w-sm">
      <Button type="button" variant="outline" onClick={syncContacts} disabled={syncing} aria-label="Sinkron WhatsApp" className="min-h-12 w-full rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:w-auto sm:px-4">
        <RefreshCw className={`h-4 w-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
        {syncing ? 'Sinkronisasi…' : <><span className="sm:hidden">Sinkron WA</span><span className="hidden sm:inline">Sinkron WhatsApp</span></>}
      </Button>
      {feedback && <p role={feedback.error ? 'alert' : 'status'} className={`mt-2 break-words text-sm leading-6 ${feedback.error ? 'text-rose-600' : 'text-emerald-700'}`}>{feedback.text}</p>}
    </div>
  );
}
