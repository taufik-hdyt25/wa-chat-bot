import { prisma } from '@/lib/prisma';
import { readFileSync } from 'node:fs';
import AppHeader from '@/components/AppHeader';
import ConnectionStatus from './ConnectionStatus';
import SettingsForm from './SettingsForm';
import { updateSettings } from './actions';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  let userStyle = await prisma.userStyle.findFirst();
  if (!userStyle) userStyle = await prisma.userStyle.create({ data: {} });

  let aiConfig = { autoReplyEnabled: false, autoReplyScope: 'all', autoReplyContactIds: [] as number[] };
  try {
    aiConfig = { ...aiConfig, ...JSON.parse(readFileSync('/app/prisma/ai-config.json', 'utf8')) };
  } catch {}
  const contacts = await prisma.contact.findMany({
    select: { id: true, name: true, phoneNumber: true },
    orderBy: { updatedAt: 'desc' },
  });

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-700 font-sans">
      <AppHeader subtitle="Pengaturan" />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <ConnectionStatus />
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Personal Writing Style</h1>
          <p className="text-slate-500 text-sm">Configure how TH Bot speaks and replies on your behalf.</p>
        </div>
        <div className="bg-slate-50 shadow-sm border border-slate-100 rounded-3xl border border-slate-200 p-8 shadow-xl">
          <SettingsForm userStyle={userStyle} autoReplyEnabled={aiConfig.autoReplyEnabled}
            autoReplyScope={aiConfig.autoReplyScope as 'all' | 'selected'} autoReplyContactIds={aiConfig.autoReplyContactIds}
            contacts={contacts} updateAction={updateSettings} />
        </div>
      </main>
    </div>
  );
}
