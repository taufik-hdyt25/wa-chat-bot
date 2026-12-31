import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getChatPage } from '@/lib/chat-history';
import { decodeMessageCursor } from '@/lib/chat-pagination';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isValidSession(req.cookies.get(AUTH_COOKIE_NAME)?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const contactId = Number(id);
  if (!Number.isSafeInteger(contactId) || contactId <= 0) return NextResponse.json({ error: 'Invalid contact' }, { status: 400 });
  const rawCursor = req.nextUrl.searchParams.get('before');
  let cursor;
  try { cursor = rawCursor ? decodeMessageCursor(rawCursor) : undefined; }
  catch { return NextResponse.json({ error: 'Invalid cursor' }, { status: 400 }); }
  if (!await prisma.contact.findUnique({ where: { id: contactId }, select: { id: true } })) return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
  return NextResponse.json(await getChatPage(contactId, cursor), { headers: { 'Cache-Control': 'no-store' } });
}
