import 'server-only';
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';

export async function runChatCommand(contactId: number, operation: 'delete' | 'read' | 'auto-reply', enabled?: boolean) {
  if (!isValidSession((await cookies()).get(AUTH_COOKIE_NAME)?.value)) {
    return { status: 401, data: { error: 'Unauthorized' } };
  }
  if (!Number.isSafeInteger(contactId) || contactId <= 0) return { status: 400, data: { error: 'Kontak tidak valid.' } };
  if (operation === 'auto-reply' && typeof enabled !== 'boolean') return { status: 400, data: { error: 'Nilai Auto Reply tidak valid.' } };
  const secret = process.env.DASHBOARD_PASS;
  if (!secret) return { status: 503, data: { error: 'Koneksi bot belum dikonfigurasi.' } };
  try {
    const base = process.env.BOT_API_URL || 'http://localhost:3001';
    const suffix = operation === 'delete' ? '' : operation === 'read' ? '/read' : '/auto-reply';
    const response = await fetch(`${base}/dashboard/chats/${contactId}${suffix}`, {
      method: operation === 'delete' ? 'DELETE' : 'POST',
      headers: { 'x-dashboard-key': secret, 'Content-Type': 'application/json' },
      ...(operation === 'auto-reply' ? { body: JSON.stringify({ enabled }) } : {}),
      signal: AbortSignal.timeout(25000), cache: 'no-store',
    });
    const data = await response.json() as { error?: string; success?: boolean; enabled?: boolean };
    return { status: response.status, data };
  } catch {
    return { status: 502, data: { error: 'Bot tidak merespons. Status chat belum dapat dipastikan.' } };
  }
}

export async function notifyAiConfigChanged() {
  const secret = process.env.DASHBOARD_PASS;
  if (!secret) return;
  try {
    const base = process.env.BOT_API_URL || 'http://localhost:3001';
    const response = await fetch(`${base}/dashboard/chats/config-refresh`, {
      method: 'POST', headers: { 'x-dashboard-key': secret }, signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.warn('AI config saved; realtime refresh unavailable.');
  } catch { console.warn('AI config saved; realtime refresh unavailable.'); }
}
