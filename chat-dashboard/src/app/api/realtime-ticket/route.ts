import { createHmac } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, isValidSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  if (!isValidSession(req.cookies.get(AUTH_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const contactId = body?.contactId;
  const connection = contactId === -1 && body?.scope === 'connection';
  const inbox = contactId === 0 && body?.scope === 'inbox';
  if (!connection && !inbox && (!Number.isSafeInteger(contactId) || contactId <= 0)) {
    return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
  }
  if (!connection && !inbox && !await prisma.contact.findUnique({ where: { id: contactId }, select: { id: true } })) {
    return NextResponse.json({ error: 'Contact not found' }, { status: 404 });
  }
  const secret = process.env.DASHBOARD_PASS;
  if (!secret) {
    return NextResponse.json({ error: 'Realtime unavailable' }, { status: 503 });
  }
  const payload = Buffer.from(JSON.stringify({ contactId, ...(connection ? { scope: 'connection' } : inbox ? { scope: 'inbox' } : {}), exp: Math.floor(Date.now() / 1000) + 60 })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return NextResponse.json({ ticket: `${payload}.${signature}` }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
