"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Search, UsersRound, ChevronRight, X } from 'lucide-react';
import { groupContacts, contactTitle, displayContactNumber, type DirectoryContact } from '@/lib/contact-directory';

export default function ContactListClient({ contacts }: { contacts: DirectoryContact[] }) {
  const [search, setSearch] = useState('');
  const groups = groupContacts(contacts, search);
  const count = groups.reduce((total, [,items]) => total + items.length, 0);
  return (
    <section aria-label="Daftar kontak" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="space-y-3 border-b border-slate-100 p-3 sm:p-4">
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-transparent bg-slate-100 px-3 focus-within:border-emerald-300 focus-within:bg-white">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input aria-label="Cari kontak" type="search" placeholder="Cari nama atau nomor" value={search} onChange={event => setSearch(event.target.value)} className="h-12 min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none sm:text-sm" />
          {search && <button type="button" aria-label="Bersihkan pencarian" onClick={() => setSearch('')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>}
        </div>
        <p aria-live="polite" className="px-1 text-sm text-slate-500">{search.trim() ? `${count} dari ${contacts.length} kontak` : `${contacts.length} kontak tersimpan`}</p>
      </div>
      {groups.length === 0 ? (
        <div className="px-5 py-14 text-center"><UsersRound className="mx-auto mb-3 h-10 w-10 text-emerald-300" aria-hidden="true" /><p className="text-base font-semibold text-slate-900">{search.trim() ? 'Kontak tidak ditemukan' : 'Belum ada kontak'}</p><p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">{search.trim() ? 'Coba nama atau nomor yang lain.' : 'Tambahkan kontak baru atau sinkronkan dari WhatsApp melalui tombol di atas.'}</p></div>
      ) : groups.map(([initial, items]) => (
        <div key={initial} role="group" aria-label={`Kontak ${initial}`}>
          <h2 className="border-y border-slate-100 bg-slate-50/80 px-4 py-2 text-xs font-bold text-emerald-700 sm:px-5">{initial}</h2>
          <ul className="divide-y divide-slate-100">{items.map(contact => (
            <li key={contact.id} data-directory-contact={contact.id}>
              <Link href={`/contacts/${contact.id}`} className="flex min-w-0 items-center gap-3 px-4 py-4 transition hover:bg-emerald-50/60 focus-visible:bg-emerald-50 sm:gap-4 sm:px-5">
                {contact.profilePictureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={contact.profilePictureUrl} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                ) : <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-base font-bold text-emerald-800">{contactTitle(contact).charAt(0).toLocaleUpperCase('id')}</span>}
                <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold leading-6 text-slate-900 sm:text-base">{contactTitle(contact)}</h3><p className="truncate text-sm leading-6 text-slate-500">{displayContactNumber(contact.phoneNumber)}</p></div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
              </Link>
            </li>
          ))}</ul>
        </div>
      ))}
    </section>
  );
}
