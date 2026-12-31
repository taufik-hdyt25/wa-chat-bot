'use client';

import { useEffect, useState } from 'react';

type Connection = { connected: boolean; qr: string | null };

export function useConnectionStatus() {
  const [status, setStatus] = useState<Connection | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    const abort = new AbortController();
    const retry = () => {
      if (stopped) return;
      setStatus(null);
      setError('Koneksi realtime terputus. Menghubungkan kembali…');
      timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** Math.min(attempts++, 5)) + Math.random() * 500);
    };
    const connect = async () => {
      try {
        const response = await fetch('/api/realtime-ticket', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contactId: -1, scope: 'connection' }),
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(10000)]),
        });
        if (response.status === 401 || response.redirected) {
          setStatus(null); setError('Sesi berakhir. Login kembali untuk melihat status koneksi.'); return;
        }
        if (!response.ok) throw new Error('Realtime unavailable');
        const { ticket } = await response.json();
        if (stopped) return;
        socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws/contacts`, ['wa-contact-v1', `ticket.${ticket}`]);
        socket.onmessage = ({ data }) => {
          if (stopped) return;
          try {
            const event = JSON.parse(data);
            if (event.type !== 'connection' || typeof event.connected !== 'boolean'
              || !(event.qr === null || typeof event.qr === 'string')) return;
            attempts = 0;
            setStatus({ connected: event.connected, qr: event.qr });
            setError(null);
          } catch { /* Ignore invalid events. */ }
        };
        socket.onclose = retry;
        socket.onerror = () => socket?.close();
      } catch { retry(); }
    };
    void connect();
    return () => { stopped = true; abort.abort(); clearTimeout(timer); socket?.close(); };
  }, []);
  return { status, error };
}
