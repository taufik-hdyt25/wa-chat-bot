"use client";

import { useState } from 'react';
import QRCode from 'react-qr-code';
import { Wifi, WifiOff, RefreshCw, QrCode, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useConnectionStatus } from './useConnectionStatus';
import SettingsSection from './SettingsSection';

export default function ConnectionStatus() {
  const { status, error } = useConnectionStatus();
  const [showQR, setShowQR] = useState(false);
  const [restarting, setRestarting] = useState(false);
  async function restart() {
    if (restarting) return;
    if (status?.connected && !window.confirm('Putuskan sesi WhatsApp? Kamu perlu scan QR lagi untuk menyambungkannya.')) return;
    setRestarting(true);
    try {
      const response = await fetch('/api/restart', { method: 'POST', signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error('Restart failed');
      setShowQR(true);
    } catch { toast.error('Koneksi belum berhasil dimulai ulang.'); }
    finally { setRestarting(false); }
  }
  return (
    <SettingsSection id="connection-heading" title="Koneksi WhatsApp" description="Status diperbarui otomatis secara realtime." icon={<Wifi className="h-5 w-5" />}>
      {error ? (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><p className="font-semibold">Menunggu koneksi realtime</p><p className="mt-1">{error}</p></div>
      ) : !status ? (
        <p role="status" className="flex items-center gap-2 py-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />Memeriksa koneksi…</p>
      ) : status.connected ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" /><div><p role="status" className="text-sm font-bold text-emerald-900">WhatsApp terhubung</p><p className="mt-1 text-sm leading-6 text-emerald-800">Siap menerima dan mengirim pesan. Balasan AI tetap mengikuti izin umum dan kontak.</p></div></div>
          <Button type="button" variant="outline" disabled={restarting} onClick={restart} className="min-h-11 w-full rounded-xl border-rose-200 text-sm text-rose-600 hover:bg-rose-50 sm:w-auto">{restarting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <WifiOff className="h-4 w-4" />}Putuskan koneksi</Button>
          <p className="text-sm leading-6 text-slate-500">Gunakan putus koneksi hanya jika ingin menautkan ulang WhatsApp.</p>
        </div>
      ) : showQR ? (
        <div className="space-y-4">
          {status.qr ? <><p className="text-sm leading-6 text-slate-600">Buka WhatsApp → Perangkat tertaut → Tautkan perangkat, lalu scan QR ini.</p><div className="mx-auto w-full max-w-[256px] rounded-xl border border-slate-100 bg-white p-3"><QRCode value={status.qr} size={256} style={{ width: '100%', height: 'auto' }} /></div><p role="status" className="text-center text-sm text-slate-500">Menunggu scan QR…</p></> : <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" />Menyiapkan kode QR…</p>}
          <Button variant="outline" type="button" onClick={() => setShowQR(false)} className="min-h-11 w-full rounded-xl sm:w-auto">Tutup QR</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-4"><p role="status" className="text-sm font-bold text-slate-900">WhatsApp belum terhubung</p><p className="mt-1 text-sm leading-6 text-slate-500">Tautkan perangkat untuk mulai mengirim dan menerima pesan.</p></div>
          <div className="flex flex-col gap-2 sm:flex-row"><Button type="button" onClick={() => setShowQR(true)} className="min-h-11 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"><QrCode className="h-4 w-4" />Tampilkan QR</Button><Button type="button" variant="outline" disabled={restarting} onClick={restart} className="min-h-11 rounded-xl">{restarting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}Mulai ulang</Button></div>
        </div>
      )}
    </SettingsSection>
  );
}
