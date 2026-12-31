"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function AutoRefresh({ contactId }: { contactId: number }) {
  const router = useRouter();

  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    const controller = new AbortController();

    const refresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => router.refresh(), 150);
    };
    const reconnect = () => {
      if (stopped) return;
      const delay = Math.min(30000, 1000 * 2 ** Math.min(attempts++, 5));
      retry = setTimeout(connect, delay + Math.random() * 500);
    };
    const connect = async () => {
      try {
        const res = await fetch('/api/realtime-ticket', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contactId, ...(contactId === 0 ? { scope: 'inbox' } : {}) }), signal: controller.signal,
        });
        if (res.status === 401 || res.redirected) {
          router.replace('/login');
          return;
        }
        if (res.status === 404) return;
        if (!res.ok) throw new Error('Realtime unavailable');
        const { ticket } = await res.json();
        if (stopped) return;
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        socket = new WebSocket(`${protocol}//${window.location.host}/ws/contacts`, ['wa-contact-v1', `ticket.${ticket}`]);
        socket.onmessage = ({ data }) => {
          if (stopped) return;
          try {
            const event = JSON.parse(data);
            if (event.type === 'ready') {
              attempts = 0;
              // Reconcile messages received while disconnected or during the initial handshake.
              refresh();
            } else if (event.type === 'reset' || ((event.type === 'message' || event.type === 'chat') && (contactId === 0 || event.contactId === contactId))) {
              if (event.type === 'message' && event.direction === 'incoming') {
                toast.info('Pesan baru diterima!');
                if ('Notification' in window && Notification.permission === 'granted') {
                  new Notification('Pesan WhatsApp Baru');
                }
              }
              refresh();
            }
          } catch { /* Ignore malformed events. */ }
        };
        socket.onclose = reconnect;
        socket.onerror = () => socket?.close();
      } catch {
        reconnect();
      }
    };
    void connect();
    return () => {
      stopped = true;
      controller.abort();
      clearTimeout(retry);
      clearTimeout(refreshTimer);
      socket?.close();
    };
  }, [contactId, router]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }, []);

  return null;
}
