import type { ReactNode } from 'react';

export default function SettingsSection({ id, title, description, icon, children }: {
  id: string; title: string; description: string; icon: ReactNode; children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-slate-100 px-4 py-5 sm:px-6">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">{icon}</span>
        <div className="min-w-0"><h2 id={id} className="text-base font-bold leading-6 text-slate-900 sm:text-lg">{title}</h2><p className="mt-1 text-sm leading-6 text-slate-500">{description}</p></div>
      </div>
      <div className="space-y-5 p-4 sm:p-6">{children}</div>
    </section>
  );
}
