import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import HeaderNavigation from './HeaderNavigation';

export default function AppHeader({ title = 'TH Bot', subtitle, avatar, backHref, actions, heading = false }: {
  title?: string; subtitle?: ReactNode; avatar?: ReactNode; backHref?: string;
  actions?: ReactNode; heading?: boolean;
}) {
  const Title = heading ? 'h1' : 'p';
  return (
    <header data-app-header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
        {backHref && <Link href={backHref} aria-label="Kembali ke chat" title="Kembali ke chat" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-500"><ArrowLeft className="h-5 w-5" aria-hidden="true" /></Link>}
        {avatar || <Link href="/" aria-label="Beranda TH Bot" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-extrabold text-emerald-800">TH</Link>}
        <div className="min-w-0 flex-1">
          <Title className="truncate text-sm font-bold leading-6 text-slate-900 sm:text-base">{title}</Title>
          {subtitle && <div className="min-w-0 truncate text-[11px] text-slate-500 sm:text-xs">{subtitle}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-1">{actions}<HeaderNavigation /></div>
      </div>
    </header>
  );
}
