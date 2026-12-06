import { NextResponse } from "next/server";

export async function POST() {
  try {
    const apiUrl = process.env.BOT_API_URL || "http://wa-bot:3001";
    const res = await fetch(`${apiUrl}/sync-contacts`, {
      method: "POST",
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Bot offline" },
      { status: 503 },
    );
  }
}
