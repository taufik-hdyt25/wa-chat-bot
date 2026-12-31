'use server';

import { revalidatePath } from 'next/cache';
import { runChatCommand } from '@/lib/dashboard-chat';

export async function setContactAutoReply(contactId: number, enabled: boolean) {
  const result = await runChatCommand(contactId, 'auto-reply', enabled);
  if (result.status !== 200 || result.data.success !== true) {
    return { error: result.data.error || 'Auto Reply belum tersimpan.' };
  }
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath('/contacts');
  revalidatePath('/');
  return { success: true };
}
