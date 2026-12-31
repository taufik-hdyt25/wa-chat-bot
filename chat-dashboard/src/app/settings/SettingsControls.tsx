'use client';

import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function SettingsToggle({ name, label, description, checked }: {
  name: string; label: string; description: string; checked: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-4 py-1">
      <div className="min-w-0"><label id={`${name}-label`} htmlFor={`${name}-switch`} className="block text-sm font-semibold leading-6 text-slate-900">{label}</label><p id={`${name}-help`} className="mt-1 text-sm leading-6 text-slate-500">{description}</p></div>
      <Switch id={`${name}-switch`} name={name} aria-labelledby={`${name}-label`} aria-describedby={`${name}-help`} defaultChecked={checked} className="data-checked:bg-emerald-600" />
    </div>
  );
}

export function SettingsSelect({ name, label, value, options }: {
  name: string; label: string; value: string; options: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <label id={`${name}-label`} htmlFor={`${name}-select`} className="block text-sm font-semibold text-slate-700">{label}</label>
      <Select name={name} defaultValue={value}>
        <SelectTrigger id={`${name}-select`} aria-labelledby={`${name}-label`} className="h-12 w-full min-w-0 rounded-xl border-slate-200 bg-slate-50 px-3 text-base text-slate-900"><SelectValue /></SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-32px)] rounded-xl bg-white">{options.map(([key, text]) => <SelectItem key={key} value={key} className="min-h-11 whitespace-normal py-3 text-sm">{text}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}
