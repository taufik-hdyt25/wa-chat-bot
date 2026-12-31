import 'server-only';
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';

export async function runChatCommand(contactId: number, operation: 'delete' | 'read') {
  if (!isValidSession((await cookies()).get(AUTH_COOKIE_NAME)?.value)) {
    return { status: 401, data: { error: 'Unauthorized' } };
  }
  if (!Number.isSafeInteger(contactId) || contactId <= 0) return { status: 400, data: { error: 'Kontak tidak valid.' } };
  const secret = process.env.DASHBOARD_PASS;
  if (!secret) return { status: 503, data: { error: 'Koneksi bot belum dikonfigurasi.' } };
  try {
    const base = process.env.BOT_API_URL || 'http://localhost:3001';
    const response = await fetch(`${base}/dashboard/chats/${contactId}${operation === 'read' ? '/read' : ''}`, {
      method: operation === 'read' ? 'POST' : 'DELETE',
      headers: { 'x-dashboard-key': secret }, signal: AbortSignal.timeout(25000), cache: 'no-store',
    });
    const data = await response.json() as { error?: string; success?: boolean };
    return { status: response.status, data };
  } catch {
    return { status: 502, data: { error: 'Bot tidak merespons. Status chat belum dapat dipastikan.' } };
  }
}
