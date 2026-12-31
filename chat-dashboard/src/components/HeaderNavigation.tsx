'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from '@base-ui/react/menu';
import { MoreVertical, MessageCircle, Users, ScrollText, Settings, Radio, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

const links = [
  { href: '/', label: 'Chat', icon: MessageCircle },
  { href: '/contacts', label: 'Kontak', icon: Users },
  { href: '/contacts/broadcast', label: 'Broadcast', icon: Radio },
  { href: '/logs', label: 'Logs', icon: ScrollText },
  { href: '/settings', label: 'Pengaturan', icon: Settings },
];

export default function HeaderNavigation() {
  const pathname = usePathname();
  const activeHref = pathname.startsWith('/contacts/broadcast') ? '/contacts/broadcast'
    : pathname.startsWith('/contacts') ? '/contacts'
    : pathname.startsWith('/settings') ? '/settings'
    : pathname.startsWith('/logs') ? '/logs' : '/';

  return (
    <Menu.Root>
      <Menu.Trigger render={<Button variant="ghost" size="icon" aria-label="Menu navigasi" title="Menu navigasi" className="h-11 w-11 shrink-0 rounded-full text-slate-500 hover:bg-slate-100 hover:text-emerald-700 focus-visible:ring-emerald-500" />}>
        <MoreVertical className="h-5 w-5" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={8} className="z-50">
          <Menu.Popup aria-label="Navigasi utama" className="w-52 max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200 bg-white p-1.5 text-sm text-slate-700 shadow-xl outline-none">
            {links.map(({ href, label, icon: Icon }) => (
              <Menu.LinkItem key={href} render={<Link href={href} />} closeOnClick aria-current={activeHref === href ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 outline-none data-[highlighted]:bg-slate-100 ${activeHref === href ? 'bg-emerald-50 font-semibold text-emerald-700' : ''}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />{label}
              </Menu.LinkItem>
            ))}
            <div className="my-1 border-t border-slate-100" />
            <Menu.LinkItem href="/api/auth/logout" closeOnClick className="flex items-center gap-3 rounded-xl px-3 py-3 text-rose-600 outline-none data-[highlighted]:bg-rose-50">
              <LogOut className="h-4 w-4" aria-hidden="true" />Keluar
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
