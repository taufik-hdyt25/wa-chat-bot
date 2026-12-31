import { NextResponse } from 'next/server';
import { runChatCommand } from '@/lib/dashboard-chat';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (new URL(req.headers.get('origin') || '').host !== req.headers.get('host')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const { id } = await params;
  const result = await runChatCommand(Number(id), 'read');
  return NextResponse.json(result.data, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}
