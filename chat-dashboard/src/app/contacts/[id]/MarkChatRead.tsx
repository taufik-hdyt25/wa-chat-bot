'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function MarkChatRead({ contactId, unreadKey }: { contactId: number; unreadKey: string | null }) {
  const processing = useRef(false);
  const lastAttempt = useRef<string | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (!unreadKey) return;
    let disposed = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const read = async () => {
      if (disposed || document.visibilityState !== 'visible' || lastAttempt.current === unreadKey) return;
      if (processing.current) { retry = setTimeout(read, 300); return; }
      processing.current = true;
      lastAttempt.current = unreadKey;
      try {
        const response = await fetch(`/api/chats/${contactId}/read`, { method: 'POST', signal: AbortSignal.timeout(30000) });
        const result = await response.json();
        if (!response.ok || !result.success) {
          toast.error(result.error || 'Status baca belum tersinkron.', { id: `read-${contactId}` });
        } else router.refresh();
      } catch { toast.error('Koneksi bot gagal; status baca belum diubah.', { id: `read-${contactId}` }); }
      finally { processing.current = false; }
    };
    void read();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') { lastAttempt.current = null; void read(); }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { disposed = true; clearTimeout(retry); document.removeEventListener('visibilitychange', onVisibility); };
  }, [contactId, unreadKey, router]);
  return null;
}
