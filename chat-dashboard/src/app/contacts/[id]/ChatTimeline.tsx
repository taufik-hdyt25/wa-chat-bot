'use client';

import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';
import { ArrowDown, LoaderCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import MessageStatus from '@/components/MessageStatus';
import { mergeMessages, reconcileLatest, type ChatPage } from '@/lib/chat-pagination';

type Anchor = { id: string; top: number };

export default function ChatTimeline({ contactId, initialPage, deleteMessageAction, children }: {
  contactId: number; initialPage: ChatPage; deleteMessageAction: (data: FormData) => Promise<void>;
  children?: React.ReactNode;
}) {
  const [state, setState] = useState({ source: initialPage, messages: initialPage.messages, nextCursor: initialPage.nextCursor });
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState(false);
  const [away, setAway] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const anchor = useRef<Anchor | null>(null);
  const stickToBottom = useRef(true);
  const userIntent = useRef(false);
  const loadingRef = useRef(false);
  const request = useRef<AbortController | null>(null);
  const cursorRef = useRef<string | null>(initialPage.nextCursor);
  const touchY = useRef<number | null>(null);

  if (state.source !== initialPage) {
    setState({ source: initialPage,
      messages: reconcileLatest(state.messages, state.source.messages, initialPage.messages),
      nextCursor: !initialPage.messages.length ? null : state.messages.length === state.source.messages.length ? initialPage.nextCursor : state.nextCursor });
  }

  const rememberPosition = useCallback(() => {
    const element = scroller.current;
    if (!element) return;
    stickToBottom.current = Math.abs(element.scrollTop) < 72;
    const top = element.getBoundingClientRect().top;
    const visible = [...element.querySelectorAll<HTMLElement>('[data-message-id]')]
      .find(row => row.getBoundingClientRect().bottom > top + 1);
    anchor.current = visible ? { id: visible.dataset.messageId!, top: visible.getBoundingClientRect().top } : null;
  }, []);

  useLayoutEffect(() => {
    cursorRef.current = state.nextCursor;
    const element = scroller.current;
    if (!element) return;
    if (stickToBottom.current) element.scrollTop = 0;
    else if (anchor.current) {
      const row = element.querySelector<HTMLElement>(`[data-message-id="${anchor.current.id}"]`);
      if (row) element.scrollTop += row.getBoundingClientRect().top - anchor.current.top;
    }
    rememberPosition();
  });

  useEffect(() => () => request.current?.abort(), []);

  const loadOlder = useCallback(async () => {
    if (loadingRef.current || !cursorRef.current) return;
    userIntent.current = false;
    loadingRef.current = true;
    setLoading(true); setFailure(false);
    const controller = new AbortController(); request.current = controller;
    try {
      const response = await fetch(`/api/contacts/${contactId}/messages?before=${encodeURIComponent(cursorRef.current)}`, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]), cache: 'no-store',
      });
      if (!response.ok || response.redirected) throw new Error('History unavailable');
      const page = await response.json() as ChatPage;
      if (controller.signal.aborted) return;
      rememberPosition();
      setState(current => ({ ...current, messages: mergeMessages(page.messages, current.messages), nextCursor: page.nextCursor }));
    } catch {
      if (!controller.signal.aborted) setFailure(true);
    } finally {
      if (!controller.signal.aborted) { loadingRef.current = false; setLoading(false); }
    }
  }, [contactId, rememberPosition]);

  function nearTop() {
    const element = scroller.current;
    return !!element && element.scrollHeight - element.clientHeight + element.scrollTop < 180;
  }
  async function remove(id: number) {
    if (deleting !== null) return;
    setDeleting(id);
    try {
      const data = new FormData(); data.set('messageId', String(id)); data.set('contactId', String(contactId));
      await deleteMessageAction(data);
      rememberPosition();
      setState(current => ({ ...current, messages: current.messages.filter(message => message.id !== id) }));
    } catch { toast.error('Pesan belum berhasil dihapus.'); }
    finally { setDeleting(null); }
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={scroller} role="region" aria-label="Riwayat chat" data-chat-scroll
        className="absolute inset-0 flex flex-col-reverse overflow-y-auto overscroll-contain [overflow-anchor:none] [scroll-behavior:auto]"
        onWheel={event => { userIntent.current = event.deltaY < 0; if (event.deltaY < 0 && nearTop()) void loadOlder(); }}
        onTouchStart={event => { touchY.current = event.touches[0]?.clientY ?? null; }}
        onTouchMove={event => { const y = event.touches[0]?.clientY; if (y !== undefined && touchY.current !== null) { userIntent.current = y > touchY.current; if (userIntent.current && nearTop()) void loadOlder(); touchY.current = y; } }}
        onPointerDown={() => { userIntent.current = true; }}
        onKeyDown={event => { if (['ArrowUp','PageUp','Home'].includes(event.key)) { userIntent.current = true; if (nearTop()) void loadOlder(); } }}
        tabIndex={0}
        onScroll={() => { rememberPosition(); setAway(!stickToBottom.current); if (userIntent.current && nearTop()) { userIntent.current = false; void loadOlder(); } }}>
        <div className="mx-auto w-full max-w-5xl shrink-0 px-3 py-4 sm:px-6 sm:py-6">
          <div className="mb-5 flex min-h-10 items-center justify-center">
            {state.nextCursor ? <button type="button" disabled={loading} onClick={() => void loadOlder()} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-slate-500 shadow-sm hover:text-emerald-700">{loading && <LoaderCircle className="h-4 w-4 animate-spin" />}{loading ? 'Memuat pesan lama…' : failure ? 'Gagal memuat. Coba lagi' : 'Muat pesan sebelumnya'}</button> : state.messages.length > 0 ? <p className="text-xs text-slate-400">Awal percakapan</p> : null}
          </div>
          {children}
          {state.messages.length === 0 ? <p className="py-12 text-center text-sm text-slate-500">Belum ada pesan dengan kontak ini.</p> : (
            <div className="space-y-4">{state.messages.map(message => {
              const outgoing = message.direction === 'outgoing';
              return <div key={message.id} data-message-id={message.id} className={`group flex flex-col ${outgoing ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[80%] ${outgoing ? 'rounded-br-md bg-emerald-100 text-slate-900' : 'rounded-bl-md border border-slate-200/70 bg-white text-slate-700'}`}>
                  <p className="whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere] sm:text-[15px]">{message.message}</p>
                </div>
                <div className="mt-1 flex items-center gap-1.5 px-1 text-[11px] text-slate-500">
                  <time dateTime={message.timestamp}>{new Date(message.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</time>
                  {outgoing && <MessageStatus status={message.waStatus} />}
                  <button type="button" title="Hapus pesan ini" aria-label={`Hapus pesan ${message.id}`} disabled={deleting !== null} onClick={() => void remove(message.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-rose-600 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>;
            })}</div>
          )}
        </div>
      </div>
      {away && <button type="button" aria-label="Ke pesan terbaru" onClick={() => { if (scroller.current) scroller.current.scrollTop = 0; stickToBottom.current = true; setAway(false); }} className="absolute right-4 bottom-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-emerald-700 shadow-lg"><ArrowDown className="h-5 w-5" /></button>}
    </div>
  );
}
