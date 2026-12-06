"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SyncContactsButton() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function syncContacts() {
    setSyncing(true);
    setError(null);
    try {
      const response = await fetch("/api/sync-contacts", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal sinkronisasi kontak");
      router.refresh();
    } catch (syncError: any) {
      setError(syncError?.message || "Gagal sinkronisasi kontak");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={syncContacts}
        disabled={syncing}
        className="flex items-center gap-2 rounded-sm border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 sm:px-4 sm:text-sm"
      >
        <svg className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M5.5 15a7 7 0 0011.9 1.5L20 13M4 11l2.6-3.5A7 7 0 0118.5 9" />
        </svg>
        {syncing ? "Syncing..." : "Sync WhatsApp"}
      </button>
      {error && <p className="absolute left-0 top-full z-10 mt-2 w-56 rounded-lg border border-rose-200 bg-white p-2 text-xs text-rose-600 shadow-lg">{error}</p>}
    </div>
  );
}
