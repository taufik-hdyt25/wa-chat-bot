'use client';

import { useEffect, useRef } from 'react';

const GROUPS = [
  { label: 'Senyum', emoji: ['😀','😃','😄','😁','😆','😂','🤣','😊','🙂','😉','😍','🥰','😘','😎','🤩','🥳','🤔','😅','🥲','😭','😢','😤','😴','🤗'] },
  { label: 'Gestur', emoji: ['👍','👎','👏','🙌','🙏','🤝','👋','👌','✌️','💪','🤞','🫶'] },
  { label: 'Favorit', emoji: ['❤️','🧡','💛','💚','💙','💜','🤍','🔥','✨','🎉','✅','💯','☕','🍕','🎂','🎁','📍','📞','💬','🚀','🌟','🌸','🐱','🐶'] },
];

export default function EmojiPicker({ onSelect, onClose }: { onSelect: (emoji: string) => void; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outside = (event: MouseEvent) => {
      if (!panel.current?.contains(event.target as Node) && !(event.target as Element).closest('[data-emoji-toggle]')) onClose();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, [onClose]);
  return (
    <div ref={panel} id="emoji-picker" role="region" aria-label="Pilihan emoji" className="absolute bottom-full left-0 z-20 mb-3 max-h-72 w-72 max-w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
      <div className="mb-2 flex items-center justify-between"><p className="text-sm font-bold">Emoji</p><button type="button" aria-label="Tutup emoji" onClick={onClose} className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100">✕</button></div>
      {GROUPS.map(group => <div key={group.label}><p className="mb-1 mt-2 text-xs font-medium text-slate-400">{group.label}</p><div className="grid grid-cols-6 gap-1">{group.emoji.map(emoji => <button key={emoji} type="button" aria-label={`Sisipkan ${emoji}`} onClick={() => onSelect(emoji)} className="rounded-lg p-1.5 text-2xl hover:bg-emerald-50 focus-visible:bg-emerald-50">{emoji}</button>)}</div></div>)}
    </div>
  );
}
