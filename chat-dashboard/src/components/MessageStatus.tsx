import { Check, CheckCheck, Clock3, CircleAlert, CircleHelp } from 'lucide-react';
import { messageStatus } from '@/lib/message-status';

export default function MessageStatus({ status }: { status: number | null }) {
  const { kind, label } = messageStatus(status);
  const Icon = kind === 'failed' ? CircleAlert : kind === 'pending' ? Clock3
    : kind === 'sent' ? Check : kind === 'read' || kind === 'delivered' ? CheckCheck : CircleHelp;
  return <span data-message-status={kind} aria-label={label} title={label} className={`inline-flex shrink-0 align-middle ${kind === 'read' ? 'text-sky-500' : kind === 'failed' ? 'text-rose-500' : 'text-slate-400'}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>;
}
