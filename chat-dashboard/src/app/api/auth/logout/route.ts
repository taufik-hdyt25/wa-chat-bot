import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME } from '@/lib/auth';

function logoutResponse() {
  // Relative redirect keeps the public origin behind Docker/reverse proxies.
  const response = new NextResponse(null, { status: 303, headers: { Location: '/login' } });
  response.cookies.delete(AUTH_COOKIE_NAME);
  return response;
}

export async function POST() { return logoutResponse(); }
export async function GET() { return logoutResponse(); }
