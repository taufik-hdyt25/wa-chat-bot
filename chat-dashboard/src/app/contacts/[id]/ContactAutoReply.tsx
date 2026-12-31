'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { setContactAutoReply } from './auto-reply-actions';

export default function ContactAutoReply({ contactId, enabled, globalEnabled, allowed }: {
  contactId: number; enabled: boolean; globalEnabled: boolean; allowed: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const active = enabled && globalEnabled && allowed;
  const hint = !globalEnabled ? 'Auto Reply umum OFF: bot tidak akan membalas otomatis.'
    : !allowed ? 'Kontak ini tidak termasuk target Auto Reply umum.'
    : enabled ? 'Auto Reply aktif untuk kontak ini.' : 'Auto Reply kontak ini OFF.';
  return (
    <div className="flex min-h-6 min-w-0 items-center gap-1.5 text-[10px] leading-4 sm:text-[11px]" title={hint}>
      <label htmlFor={`contact-auto-reply-${contactId}`} className="shrink-0 text-slate-500"><span aria-hidden="true" className="sm:hidden">AI</span><span aria-hidden="true" className="hidden sm:inline">Auto Reply</span><span className="sr-only">Auto Reply kontak</span></label>
      <Switch id={`contact-auto-reply-${contactId}`} checked={enabled} disabled={pending}
        aria-label="Auto Reply kontak" aria-describedby={`contact-auto-reply-hint-${contactId}`}
        className={active ? 'data-checked:bg-emerald-600' : 'data-checked:bg-slate-400'}
        onCheckedChange={value => startTransition(async () => {
          try {
            const result = await setContactAutoReply(contactId, value);
            if (result.error) toast.error(result.error);
            else { toast.success(value ? 'Auto Reply kontak diizinkan. Sakelar umum tetap berlaku.' : 'Auto Reply kontak dimatikan.'); router.refresh(); }
          } catch { toast.error('Auto Reply belum tersimpan.'); }
        })} />
      <span className={`min-w-0 truncate ${active ? 'text-emerald-700' : 'text-slate-400'}`} aria-hidden="true">
        {pending ? '…' : !globalEnabled ? <><span className="sm:hidden">G:OFF</span><span className="hidden sm:inline">Global OFF</span></> : !allowed ? <><span className="sm:hidden">OFF</span><span className="hidden sm:inline">Di luar target</span></> : active ? 'ON' : 'OFF'}
      </span>
      <span id={`contact-auto-reply-hint-${contactId}`} className="sr-only">{hint}</span>
    </div>
  );
}
