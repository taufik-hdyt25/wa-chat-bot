"use client";

import { useTransition, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { updateSettings } from "./actions";

export default function SettingsForm({
  userStyle,
  autoReplyEnabled = false,
  autoReplyScope = "all",
  autoReplyContactIds = [],
  contacts = [],
  updateAction,
}: {
  userStyle: any;
  autoReplyEnabled?: boolean;
  autoReplyScope?: "all" | "selected";
  autoReplyContactIds?: number[];
  contacts?: Array<{ id: number; name: string | null; phoneNumber: string }>;
  updateAction?: (formData: FormData) => Promise<any>;
}) {
  const [isPending, startTransition] = useTransition();
  const [minDelay, setMinDelay] = useState<number>(userStyle.replyDelayMin ?? 3);
  const [maxDelay, setMaxDelay] = useState<number>(userStyle.replyDelayMax ?? 8);
  const [typingDelayBefore, setTypingDelayBefore] = useState<number>(userStyle.typingDelayBefore ?? 2);
  const [contactSearch, setContactSearch] = useState("");
  const [selectedContactIds, setSelectedContactIds] = useState<number[]>(autoReplyContactIds);

  const filteredContacts = contacts.filter((contact) => {
    const query = contactSearch.trim().toLowerCase();
    if (!query) return true;
    return `${contact.name || ""} ${contact.phoneNumber}`.toLowerCase().includes(query);
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("autoReplyContactIds", selectedContactIds.join(","));
    startTransition(async () => {
      try {
        const action = updateAction || updateSettings;
        await action(formData);
        toast.success("TH Bot settings saved successfully!");
      } catch (err: any) {
        toast.error(err?.message || "Failed to save configuration.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="general-auto-reply" className="text-sm font-bold text-slate-900"><span aria-hidden="true">Auto-Reply AI Pesan WA Masuk</span><span className="sr-only">Auto Reply umum</span></Label>
            <p className="text-xs text-slate-500 mt-1">
              Default OFF. Sakelar utama ini harus ON agar Auto Reply kontak dapat berjalan.
            </p>
          </div>
          <Switch id="general-auto-reply" aria-label="Auto Reply umum" name="autoReplyEnabled" defaultChecked={autoReplyEnabled === true} />
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <Label className="text-sm font-semibold text-slate-800">Target auto-reply</Label>
          <div className="flex flex-col gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="autoReplyScope" value="all" defaultChecked={autoReplyScope === "all"} />
              Semua kontak yang diizinkan AI
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="autoReplyScope" value="selected" defaultChecked={autoReplyScope === "selected"} />
              Hanya kontak yang dipilih
            </label>
          </div>
          {contacts.length > 0 && (
            <Input
              type="search"
              value={contactSearch}
              onChange={(event) => setContactSearch(event.target.value)}
              placeholder="Cari nama atau nomor kontak..."
              aria-label="Cari kontak auto-reply"
              className="h-10 bg-white text-sm"
            />
          )}
          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1">
            {contacts.length === 0 ? (
              <p className="p-2 text-xs text-slate-500">Belum ada kontak tersimpan.</p>
            ) : filteredContacts.length === 0 ? (
              <p className="p-2 text-xs text-slate-500">Kontak tidak ditemukan.</p>
            ) : filteredContacts.map((contact) => (
              <label key={contact.id} className="flex min-h-11 min-w-0 items-center gap-2 rounded px-2 py-2 hover:bg-white">
                <input
                  type="checkbox"
                  name="autoReplyContactIds"
                  value={contact.id}
                  checked={selectedContactIds.includes(contact.id)}
                  onChange={(event) => {
                    setSelectedContactIds((current) => event.target.checked
                      ? [...new Set([...current, contact.id])]
                      : current.filter((id) => id !== contact.id));
                  }}
                />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{contact.name || contact.phoneNumber}</span>
                {contact.name && <span className="ml-auto hidden max-w-[45%] truncate text-xs text-slate-400 sm:inline">{contact.phoneNumber}</span>}
              </label>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">Mode “Semua kontak” mengabaikan daftar pilihan. Mode “Hanya kontak yang dipilih” hanya membalas ID yang dicentang.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label className="text-slate-600">Language</Label>
          <Select name="language" defaultValue={userStyle.language}>
            <SelectTrigger className="w-full bg-slate-50 border-slate-200 text-slate-900 h-12 rounded-sm focus:ring-blue-500">
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent className="bg-slate-50 border border-slate-200 text-slate-900 rounded-sm">
              <SelectItem value="id">Indonesian</SelectItem>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="javanese">Javanese</SelectItem>
              <SelectItem value="sundanese">Sundanese</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-3">
          <Label className="text-slate-600">Tone</Label>
          <Select name="tone" defaultValue={userStyle.tone}>
            <SelectTrigger className="w-full bg-slate-50 border-slate-200 text-slate-900 h-12 rounded-sm focus:ring-blue-500">
              <SelectValue placeholder="Select tone" />
            </SelectTrigger>
            <SelectContent className="bg-slate-50 border border-slate-200 text-slate-900 rounded-sm">
              <SelectItem value="casual">Casual / Santai</SelectItem>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="friendly">Friendly / Ramah</SelectItem>
              <SelectItem value="sarcastic">Sarcastic / Ketus</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <Label className="text-slate-600">Formality Level</Label>
          <Select name="formality" defaultValue={userStyle.formality}>
            <SelectTrigger className="w-full bg-slate-50 border-slate-200 text-slate-900 h-12 rounded-sm focus:ring-blue-500">
              <SelectValue placeholder="Select formality" />
            </SelectTrigger>
            <SelectContent className="bg-slate-50 border border-slate-200 text-slate-900 rounded-sm">
              <SelectItem value="low">Low (Gue/Lu, Aku/Kamu)</SelectItem>
              <SelectItem value="medium">Medium (Saya/Anda)</SelectItem>
              <SelectItem value="high">High (Bapak/Ibu, Sangat Sopan)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <Label className="text-slate-600">Message Length</Label>
          <Select name="messageLength" defaultValue={userStyle.messageLength}>
            <SelectTrigger className="w-full bg-slate-50 border-slate-200 text-slate-900 h-12 rounded-sm focus:ring-blue-500">
              <SelectValue placeholder="Select length" />
            </SelectTrigger>
            <SelectContent className="bg-slate-50 border border-slate-200 text-slate-900 rounded-sm">
              <SelectItem value="short">Short (To the point)</SelectItem>
              <SelectItem value="medium">Medium (Balanced)</SelectItem>
              <SelectItem value="long">Long (Detailed)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <Label className="text-slate-600">Emoji Usage</Label>
          <Select name="emojiUsage" defaultValue={userStyle.emojiUsage}>
            <SelectTrigger className="w-full bg-slate-50 border-slate-200 text-slate-900 h-12 rounded-sm focus:ring-blue-500">
              <SelectValue placeholder="Select emoji usage" />
            </SelectTrigger>
            <SelectContent className="bg-slate-50 border border-slate-200 text-slate-900 rounded-sm">
              <SelectItem value="none">None (Tanpa Emoji)</SelectItem>
              <SelectItem value="low">Low (1-2 Emoji)</SelectItem>
              <SelectItem value="high">High (Banyak Emoji 🔥💯)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="pt-4 flex items-center justify-between border-t border-slate-200">
        <div>
          <h4 className="text-slate-900 font-medium text-sm">Use Slang / Bahasa Gaul</h4>
          <p className="text-xs text-slate-500 mt-1">Mengizinkan AI menggunakan singkatan spt &quot;yg&quot;, &quot;dgn&quot;, &quot;bgt&quot;.</p>
        </div>
        <Switch name="slangUsage" defaultChecked={userStyle.slangUsage} className="data-[state=checked]:bg-blue-600" />
      </div>

      <div className="pt-4 flex items-center justify-between border-t border-slate-200">
        <div>
          <h4 className="text-slate-900 font-medium text-sm">Respond to Group Chats</h4>
          <p className="text-xs text-slate-500 mt-1">Jika aktif, bot juga akan merespons pesan di dalam grup WA.</p>
        </div>
        <Switch name="respondToGroups" defaultChecked={userStyle.respondToGroups} className="data-[state=checked]:bg-blue-600" />
      </div>

      {/* Human-like Reply Delay & Typing Simulation */}
      <div className="pt-6 border-t border-slate-200">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base">⏳</span>
            <Label className="text-slate-800 font-semibold text-sm">Durasi & Ritme Balasan (Anti Kelihatan AI)</Label>
            <span className="bg-amber-100 text-amber-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">Human-like</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Bot akan menunggu jeda acak sebelum membalas agar terkesan manusiawi dan tidak langsung membalas dalam hitungan milidetik.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="mb-4">
          <Label className="text-xs text-slate-500 mb-2 block font-medium">Pilihan Cepat (Presets):</Label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: "Instan", desc: "0 dtk (Langsung)", min: 0, max: 0, typingBefore: 0 },
              { label: "Cepat", desc: "2 - 5 dtk (Baca 1s)", min: 2, max: 5, typingBefore: 1 },
              { label: "Alami", desc: "3 - 8 dtk (Baca 2s)", min: 3, max: 8, typingBefore: 2, badge: "Rekomendasi" },
              { label: "Santai", desc: "8 - 18 dtk (Baca 3s)", min: 8, max: 18, typingBefore: 3 },
            ].map((preset) => {
              const isSelected = minDelay === preset.min && maxDelay === preset.max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMinDelay(preset.min);
                    setMaxDelay(preset.max);
                    setTypingDelayBefore(preset.typingBefore);
                  }}
                  className={`p-2.5 rounded-sm border text-left transition-all relative ${
                    isSelected
                      ? "border-blue-500 bg-blue-50 text-blue-900 ring-1 ring-blue-500"
                      : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                  }`}
                >
                  {preset.badge && (
                    <span className="absolute -top-2 right-1.5 bg-blue-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                      {preset.badge}
                    </span>
                  )}
                  <div className="font-semibold text-xs">{preset.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{preset.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Min / Max Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-4 rounded-sm border border-slate-200">
          <div>
            <Label className="text-xs text-slate-600 font-medium mb-1.5 block">
              Total Jeda Minimal (Detik)
            </Label>
            <div className="relative">
              <Input
                type="number"
                name="replyDelayMin"
                min="0"
                max="120"
                value={minDelay}
                onChange={(e) => setMinDelay(Math.max(0, parseInt(e.target.value) || 0))}
                className="h-10 text-sm pr-12"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">detik</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Waktu tunggu total paling cepat</p>
          </div>

          <div>
            <Label className="text-xs text-slate-600 font-medium mb-1.5 block">
              Total Jeda Maksimal (Detik)
            </Label>
            <div className="relative">
              <Input
                type="number"
                name="replyDelayMax"
                min="0"
                max="120"
                value={maxDelay}
                onChange={(e) => setMaxDelay(Math.max(0, parseInt(e.target.value) || 0))}
                className="h-10 text-sm pr-12"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">detik</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Waktu tunggu total paling lambat</p>
          </div>

          <div className="sm:col-span-2 pt-2 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600">
            <span className="text-blue-500">💡</span>
            <span>
              {minDelay === 0 && maxDelay === 0 ? (
                <>AI akan membalas <b>langsung seketika</b> tanpa jeda.</>
              ) : minDelay === maxDelay ? (
                <>AI akan selalu membalas setelah jeda tepat <b>{minDelay} detik</b>.</>
              ) : (
                <>AI akan membalas secara acak antara <b>{Math.min(minDelay, maxDelay)} s/d {Math.max(minDelay, maxDelay)} detik</b> untuk setiap pesan.</>
              )}
            </span>
          </div>
        </div>

        {/* Simulate Typing Toggle & Read Delay */}
        <div className="mt-4 p-4 rounded-sm bg-white border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="pr-4">
              <div className="flex items-center gap-2">
                <h4 className="text-slate-900 font-medium text-sm">Simulasi Mengetik (Typing Indicator)</h4>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-semibold px-1.5 py-0.5 rounded">
                  Sangat Natural
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                WhatsApp akan menampilkan status <i>&quot;Sedang mengetik...&quot;</i> ke lawan bicara sebelum pesan terkirim.
              </p>
            </div>
            <Switch 
              name="simulateTyping" 
              defaultChecked={userStyle.simulateTyping ?? true} 
              className="data-[state=checked]:bg-blue-600 flex-shrink-0" 
            />
          </div>

          <div className="pt-3 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <Label className="text-xs text-slate-800 font-semibold block">
                  Jeda Sebelum Mulai Mengetik (Waktu Baca Notifikasi / Mikir)
                </Label>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Waktu jeda diam saat pesan baru masuk sebelum status <i>&quot;Sedang mengetik...&quot;</i> muncul (agar tidak langsung mengetik dalam hitungan milidetik).
                </p>
              </div>
              <div className="relative w-full sm:w-36 flex-shrink-0">
                <Input
                  type="number"
                  name="typingDelayBefore"
                  min="0"
                  max="30"
                  value={typingDelayBefore}
                  onChange={(e) => setTypingDelayBefore(Math.max(0, parseInt(e.target.value) || 0))}
                  className="h-9 text-sm pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">detik</span>
              </div>
            </div>
            <div className="mt-2.5 text-[11px] text-blue-700 bg-blue-50/80 p-2.5 rounded border border-blue-100 flex items-center gap-2">
              <span className="text-base">👤</span>
              <span>
                Alur natural: <b>Pesan masuk</b> ➔ Jeda diam <b>{typingDelayBefore} dtk</b> (membaca pesan) ➔ Status <b>&quot;Sedang mengetik...&quot;</b> ➔ <b>Pesan terkirim</b>.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Persona Section */}
      <div className="pt-4 border-t border-slate-200">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base">🎭</span>
            <Label className="text-slate-800 font-semibold text-sm">Persona AI (Karakter Kamu)</Label>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Deskripsikan dirimu sedetail mungkin — cara bicara, kata-kata khas, kebiasaan, dan bagaimana kamu merespons situasi tertentu.
            Semakin detail, semakin mirip AI dengan kamu.
          </p>
          <div className="mt-2 bg-blue-50 border border-blue-100 rounded-sm p-3">
            <p className="text-xs text-blue-700 font-medium mb-1">Contoh isian yang bagus:</p>
            <p className="text-xs text-blue-600 italic leading-relaxed">
              &quot;Saya Taufik, cowok 25 tahun. Saya sering pakai kata &apos;gas&apos;, &apos;bro&apos;, &apos;sip&apos;, &apos;wkwk&apos;. 
              Kalau diajak janjian saya bilang &apos;ntar konfirmasi dulu ya&apos;. 
              Kalau ada yang nanya kerjaan, jawab &apos;lagi sibuk, nanti coba tanya lagi&apos;. 
              Saya tidak suka basa-basi panjang dan lebih suka jawaban singkat tapi jelas.&quot;
            </p>
          </div>
        </div>
        <Textarea 
          name="persona" 
          defaultValue={userStyle.persona || ""} 
          rows={6}
          placeholder="Deskripsikan karaktermu di sini: cara bicara, kata-kata khas, kebiasaanmu, bagaimana cara kamu merespons situasi tertentu..."
          className="resize-none text-sm"
        />
      </div>

      {/* Custom Instructions */}
      <div className="pt-4 border-t border-slate-200">
        <Label className="text-slate-600 mb-2 block">Custom Instructions (Opsional)</Label>
        <p className="text-xs text-slate-500 mb-4">
          Instruksi spesifik agar bot tidak terdengar kaku. Contoh: <i className="text-slate-500">&quot;Gunakan kata &apos;gue&apos; dan &apos;lu&apos;. Jangan panggil &apos;Bapak/Ibu&apos;. Jawab sesingkat mungkin tanpa basa-basi.&quot;</i>
        </p>
        <Textarea 
          name="customInstructions" 
          defaultValue={userStyle.customInstructions || ""} 
          rows={4}
          placeholder="Masukkan instruksi khusus di sini..."
          className="resize-none"
        />
      </div>

      <div className="pt-6">
        <Button 
          type="submit" 
          disabled={isPending}
          className="w-full h-14 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-base font-bold rounded-sm transition-all shadow-lg shadow-blue-500/25 active:scale-[0.98]"
        >
          {isPending ? "Saving TH Bot settings..." : "Save TH Bot settings"}
        </Button>
      </div>
    </form>
  );
}
