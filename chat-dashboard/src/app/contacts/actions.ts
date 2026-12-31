"use server";

import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';
import { normalizeChatPhone } from '@/lib/chat-composer';

export async function addContact(formData: FormData) {
  if (!isValidSession((await cookies()).get(AUTH_COOKIE_NAME)?.value)) throw new Error('Unauthorized');
  const phoneNumber = normalizeChatPhone(formData.get('phoneNumber'));
  const rawName = formData.get('name');
  if (rawName !== null && (typeof rawName !== 'string' || rawName.length > 100)) throw new Error('Nama maksimal 100 karakter.');
  const name = typeof rawName === 'string' ? rawName.trim() : '';

  // Existing full-JID contacts remain usable without creating another duplicate.
  const existing = await prisma.contact.findFirst({
    where: { phoneNumber: { in: [phoneNumber, `${phoneNumber}@s.whatsapp.net`] } },
    orderBy: { id: 'asc' }, select: { id: true },
  });
  if (existing) return existing;
  const contact = await prisma.contact.upsert({
    where: { phoneNumber }, update: {},
    create: { phoneNumber, name: name || null }, select: { id: true },
  });
  revalidatePath('/');
  revalidatePath('/contacts');
  return contact;
}
