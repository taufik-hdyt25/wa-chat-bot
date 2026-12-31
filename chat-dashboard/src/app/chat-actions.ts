'use server';

import { revalidatePath } from 'next/cache';
import { runChatCommand } from '@/lib/dashboard-chat';

export async function deleteChat(contactId: number) {
  const result = await runChatCommand(contactId, 'delete');
  if (result.status !== 200 || !result.data.success) return { error: result.data.error || 'Chat belum berhasil dihapus.' };
  revalidatePath('/');
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath('/logs');
  return { success: true };
}
