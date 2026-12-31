"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Paperclip, Smile, Send, LoaderCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { insertEmoji } from '@/lib/chat-composer';
import EmojiPicker from './EmojiPicker';

export default function ChatInput({ contactId, sendMessageAction }: {
  contactId: number;
  sendMessageAction: (payload: {
    message: string; contactId: number; mediaData?: string; mediaMimeType?: string; mediaFileName?: string;
  }) => Promise<{ error?: string; success?: boolean }>;
}) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const closeEmoji = useCallback(() => setShowEmoji(false), []);

  useEffect(() => {
    const input = textarea.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 192)}px`;
  }, [message]);

  function addEmoji(emoji: string) {
    const input = textarea.current;
    const result = insertEmoji(message, emoji, input?.selectionStart ?? message.length, input?.selectionEnd ?? message.length);
    setMessage(result.text);
    requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(result.caret, result.caret); });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!message.trim() && !selectedFile) || isSending) return;
    setIsSending(true);
    setShowEmoji(false);
    try {
      let mediaData, mediaMimeType, mediaFileName;
      if (selectedFile) {
        if (selectedFile.size > 25 * 1024 * 1024) { toast.error('Ukuran file maksimal 25 MB.'); return; }
        const bytes = new Uint8Array(await selectedFile.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        mediaData = window.btoa(binary);
        mediaMimeType = selectedFile.type || 'application/octet-stream';
        mediaFileName = selectedFile.name;
      }
      const result = await sendMessageAction({ message, contactId, mediaData, mediaMimeType, mediaFileName });
      if (result.error) { toast.error(result.error); return; }
      setMessage('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success('Message sent successfully!');
    } catch { toast.error('Failed to send message.'); }
    finally { setIsSending(false); }
  }

  return (
    <div className="sticky bottom-0 z-10 w-full border-t border-slate-200 bg-slate-50 p-3 shadow-sm sm:p-4">
      <form onSubmit={handleSubmit} className="relative mx-auto flex max-w-5xl flex-col gap-2">
        {showEmoji && <EmojiPicker onSelect={addEmoji} onClose={closeEmoji} />}
        {selectedFile && <div className="flex max-w-full items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"><Paperclip className="h-3 w-3 shrink-0" /><span className="max-w-52 truncate">{selectedFile.name}</span><button type="button" disabled={isSending} aria-label="Hapus lampiran" onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}><X className="h-4 w-4" /></button></div>}
        <div className="flex items-end gap-1.5 sm:gap-3">
          <Button type="button" variant="ghost" size="icon" aria-label="Pilih emoji" aria-expanded={showEmoji} aria-controls="emoji-picker" data-emoji-toggle disabled={isSending} onClick={() => setShowEmoji(!showEmoji)} className="mb-1 shrink-0 text-slate-500"><Smile className="h-5 w-5" /></Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Tambah lampiran" disabled={isSending} onClick={() => fileInputRef.current?.click()} className="mb-1 shrink-0 text-slate-500"><Paperclip className="h-5 w-5" /></Button>
          <input type="file" ref={fileInputRef} aria-label="Lampiran pesan" onChange={event => setSelectedFile(event.target.files?.[0] || null)} className="hidden" />
          <textarea ref={textarea} rows={1} value={message} maxLength={10000} onChange={event => setMessage(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                event.preventDefault(); event.currentTarget.form?.requestSubmit();
              }
            }}
            aria-label="Pesan" aria-describedby="composer-help" placeholder="Tulis pesan..." disabled={isSending}
            className="max-h-48 min-h-12 min-w-0 flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:opacity-60" />
          <Button type="submit" size="icon" aria-label="Kirim pesan" disabled={(!message.trim() && !selectedFile) || isSending} className="h-12 w-12 shrink-0 rounded-2xl bg-emerald-600 text-white hover:bg-emerald-700">{isSending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}</Button>
        </div>
        <p id="composer-help" className="pl-1 text-[10px] text-slate-400 sm:pl-24">Enter untuk baris baru · Ctrl/⌘ + Enter untuk kirim</p>
      </form>
    </div>
  );
}
