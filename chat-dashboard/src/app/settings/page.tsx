import { prisma } from '@/lib/prisma';
import { readAiConfig } from '@/lib/ai-config';
import AppHeader from '@/components/AppHeader';
import ConnectionStatus from './ConnectionStatus';
import SettingsForm from './SettingsForm';
import { updateSettings } from './actions';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  let userStyle = await prisma.userStyle.findFirst();
  if (!userStyle) userStyle = await prisma.userStyle.create({ data: {} });

  const aiConfig = readAiConfig();

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-700 font-sans">
      <AppHeader subtitle="Pengaturan" />
      <main className="mx-auto w-full max-w-3xl space-y-4 px-3 pt-6 pb-4 sm:space-y-6 sm:px-6 sm:pt-8">
        <div className="px-1"><p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Preferensi bot</p><h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Pengaturan</h1><p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">Kelola koneksi, balasan otomatis, dan gaya bahasa dalam satu tempat.</p></div>
        <ConnectionStatus />
        <SettingsForm userStyle={userStyle} autoReplyEnabled={aiConfig.autoReplyEnabled} updateAction={updateSettings} />
      </main>
    </div>
  );
}
