"use client";

import { useTransition, useState } from 'react';
import type { UserStyle } from '@prisma/client';
import { Bot, MessageSquareText, Timer, UserRound, Save, LoaderCircle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import SettingsSection from './SettingsSection';
import { SettingsToggle, SettingsSelect } from './SettingsControls';
import { updateSettings } from './actions';

const presets = [
  { label: 'Instan', detail: 'Tanpa jeda', min: 0, max: 0, typing: 0 },
  { label: 'Cepat', detail: '2–5 detik', min: 2, max: 5, typing: 1 },
  { label: 'Alami', detail: '3–8 detik', min: 3, max: 8, typing: 2 },
  { label: 'Santai', detail: '8–18 detik', min: 8, max: 18, typing: 3 },
];

export default function SettingsForm({ userStyle, autoReplyEnabled = false, updateAction }: {
  userStyle: UserStyle; autoReplyEnabled?: boolean;
  updateAction?: (data: FormData) => Promise<{ success: boolean }>;
}) {
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [minDelay, setMinDelay] = useState(userStyle.replyDelayMin ?? 3);
  const [maxDelay, setMaxDelay] = useState(userStyle.replyDelayMax ?? 8);
  const [typingDelay, setTypingDelay] = useState(userStyle.typingDelayBefore ?? 2);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const result = await (updateAction || updateSettings)(data);
        if (!result.success) throw new Error('Pengaturan belum tersimpan.');
        setDirty(false); setSaved(true);
        toast.success('Pengaturan berhasil disimpan.');
      } catch { toast.error('Pengaturan belum tersimpan. Periksa koneksi lalu coba lagi.'); }
    });
  }

  return (
    <form onSubmit={submit} onChange={() => { setDirty(true); setSaved(false); }} className="space-y-4 sm:space-y-6">
      <fieldset disabled={pending} className="min-w-0 space-y-4 disabled:opacity-70 sm:space-y-6">
        <SettingsSection id="automation-heading" title="Auto Reply" description="Izin utama untuk balasan otomatis." icon={<Bot className="h-5 w-5" />}>
          <SettingsToggle name="autoReplyEnabled" label="Auto Reply umum" checked={autoReplyEnabled === true} description="Default OFF. Nyalakan untuk mengizinkan kontak yang sudah dipilih membalas otomatis." />
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50 p-3.5 text-sm leading-6 text-emerald-900"><ShieldCheck className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" /><p>Setiap kontak tetap default <strong>OFF</strong>. Aktifkan lewat toggle di detail kontak. Mematikan sakelar umum menjeda semuanya, tanpa mereset pilihan kontak.</p></div>
          <div className="border-t border-slate-100 pt-4"><SettingsToggle name="respondToGroups" label="Izinkan balasan di grup" checked={userStyle.respondToGroups} description="Tetap membutuhkan Auto Reply umum dan toggle grup tersebut aktif." /></div>
        </SettingsSection>

        <SettingsSection id="writing-heading" title="Gaya bahasa" description="Sesuaikan cara bot menulis pesan." icon={<MessageSquareText className="h-5 w-5" />}>
          <div className="grid min-w-0 gap-5 sm:grid-cols-2">
            <SettingsSelect name="language" label="Bahasa" value={userStyle.language} options={[["id","Indonesia"],["en","Inggris"],["javanese","Jawa"],["sundanese","Sunda"]]} />
            <SettingsSelect name="tone" label="Nada bicara" value={userStyle.tone} options={[["casual","Santai"],["professional","Profesional"],["friendly","Ramah"],["sarcastic","Sarkastis / ketus"]]} />
            <SettingsSelect name="formality" label="Tingkat kesopanan" value={userStyle.formality} options={[["low","Kasual — aku / kamu"],["medium","Netral — saya / Anda"],["high","Formal — Bapak / Ibu"]]} />
            <SettingsSelect name="messageLength" label="Panjang balasan" value={userStyle.messageLength} options={[["short","Singkat"],["medium","Sedang"],["long","Detail"]]} />
            <SettingsSelect name="emojiUsage" label="Penggunaan emoji" value={userStyle.emojiUsage} options={[["none","Tanpa emoji"],["low","Sedikit — 1–2 emoji"],["high","Lebih ekspresif"]]} />
          </div>
          <div className="border-t border-slate-100 pt-4"><SettingsToggle name="slangUsage" label="Gunakan bahasa gaul" checked={userStyle.slangUsage} description="Izinkan singkatan sehari-hari seperti “yg”, “dgn”, dan “bgt”." /></div>
        </SettingsSection>

        <SettingsSection id="timing-heading" title="Jeda & indikator mengetik" description="Atur ritme balasan sesuai kebutuhan." icon={<Timer className="h-5 w-5" />}>
          <div><p id="preset-label" className="mb-3 text-sm font-semibold text-slate-700">Pilihan cepat</p><div role="group" aria-labelledby="preset-label" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {presets.map(preset => {
              const selected = minDelay === preset.min && maxDelay === preset.max && typingDelay === preset.typing;
              return <button key={preset.label} type="button" aria-pressed={selected} onClick={() => { setMinDelay(preset.min); setMaxDelay(preset.max); setTypingDelay(preset.typing); setDirty(true); setSaved(false); }} className={`min-h-[72px] min-w-0 rounded-xl border px-3 py-3 text-left transition ${selected ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}><span className="block text-sm font-semibold text-slate-900">{preset.label}</span><span className="mt-1 block text-sm text-slate-500">{preset.detail}</span></button>;
            })}
          </div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="reply-delay-min" className="mb-2 block text-sm font-semibold text-slate-700">Jeda minimal <span className="font-normal text-slate-500">(detik)</span></label><Input id="reply-delay-min" name="replyDelayMin" type="number" inputMode="numeric" min={0} max={120} value={minDelay} onChange={event => setMinDelay(Math.max(0, Number(event.target.value) || 0))} className="h-12 rounded-xl bg-slate-50 text-base" /></div>
            <div><label htmlFor="reply-delay-max" className="mb-2 block text-sm font-semibold text-slate-700">Jeda maksimal <span className="font-normal text-slate-500">(detik)</span></label><Input id="reply-delay-max" name="replyDelayMax" type="number" inputMode="numeric" min={0} max={120} value={maxDelay} onChange={event => setMaxDelay(Math.max(0, Number(event.target.value) || 0))} className="h-12 rounded-xl bg-slate-50 text-base" /></div>
          </div>
          <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-6 text-slate-600">{minDelay === 0 && maxDelay === 0 ? 'Balasan dikirim tanpa jeda tambahan setelah AI selesai.' : `Jeda acak ${Math.min(minDelay,maxDelay)}–${Math.max(minDelay,maxDelay)} detik sebelum mengirim balasan.`}</p>
          <div className="border-t border-slate-100 pt-4"><SettingsToggle name="simulateTyping" label="Tampilkan sedang mengetik" checked={userStyle.simulateTyping ?? true} description="Tampilkan indikator mengetik sebelum balasan dikirim." /></div>
          <div><label htmlFor="typing-delay" className="mb-2 block text-sm font-semibold text-slate-700">Jeda sebelum mengetik <span className="font-normal text-slate-500">(detik)</span></label><Input id="typing-delay" name="typingDelayBefore" type="number" inputMode="numeric" min={0} max={30} value={typingDelay} onChange={event => setTypingDelay(Math.max(0, Number(event.target.value) || 0))} className="h-12 rounded-xl bg-slate-50 text-base" /><p className="mt-2 text-sm leading-6 text-slate-500">Waktu tunggu sebelum indikator mengetik mulai muncul.</p></div>
        </SettingsSection>

        <SettingsSection id="persona-heading" title="Karakter & instruksi" description="Beri konteks agar balasan terasa sesuai denganmu." icon={<UserRound className="h-5 w-5" />}>
          <div><label htmlFor="persona" className="mb-2 block text-sm font-semibold text-slate-700">Karakter kamu</label><Textarea id="persona" name="persona" defaultValue={userStyle.persona || ''} rows={5} placeholder="Contoh: Saya suka jawaban singkat, santai, dan sering memakai kata “sip”." className="min-h-36 resize-y rounded-xl bg-slate-50 text-base leading-7" /><p className="mt-2 text-sm leading-6 text-slate-500">Ceritakan cara bicara, kebiasaan, dan sapaan yang kamu gunakan.</p></div>
          <div><label htmlFor="custom-instructions" className="mb-2 block text-sm font-semibold text-slate-700">Instruksi tambahan <span className="font-normal text-slate-400">(opsional)</span></label><Textarea id="custom-instructions" name="customInstructions" defaultValue={userStyle.customInstructions || ''} rows={4} placeholder="Contoh: Jawab ringkas. Jangan membuat janji tanpa persetujuan saya." className="min-h-28 resize-y rounded-xl bg-slate-50 text-base leading-7" /></div>
        </SettingsSection>
      </fieldset>
      <div className="sticky bottom-0 z-20 -mx-3 border-t border-slate-200 bg-white/95 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-5" data-settings-save>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p aria-live="polite" className="text-center text-sm text-slate-500 sm:text-left">{pending ? 'Menyimpan pengaturan…' : dirty ? 'Ada perubahan yang belum disimpan' : saved ? 'Semua perubahan sudah disimpan' : 'Perubahan berlaku setelah disimpan'}</p>
          <Button type="submit" disabled={pending} className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 sm:w-auto sm:min-w-48">{pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{pending ? 'Menyimpan…' : 'Simpan pengaturan'}</Button>
        </div>
      </div>
    </form>
  );
}
