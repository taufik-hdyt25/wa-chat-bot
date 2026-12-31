import { prisma } from "@/lib/prisma";
import AppHeader from '@/components/AppHeader';
import BroadcastForm from "./BroadcastForm";

export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const contacts = await prisma.contact.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-700 font-sans flex flex-col">
      <AppHeader subtitle="Broadcast" />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
        <div className="bg-slate-50 shadow-sm border border-slate-100 border border-slate-200 rounded-sm p-4 sm:p-6 shadow-xl">
          <h1 className="text-lg font-bold text-slate-900 mb-2">Buat Pesan Siaran</h1>
          <p className="text-sm text-slate-500 mb-6">
            Pesan ini akan dikirimkan ke kontak-kontak yang Anda pilih. Harap gunakan fitur ini dengan bijak agar nomor WhatsApp tidak diblokir.
          </p>
          
          <BroadcastForm contacts={contacts} />
        </div>
      </main>
    </div>
  );
}
