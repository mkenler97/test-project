import { NextResponse } from 'next/server';
import { getRedis, KV_KEYS } from '@/lib/redis';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const redis = getRedis();
    const notes = await redis.get<string>(KV_KEYS.watchlist);
    return NextResponse.json({ notes: notes || '' });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const { notes } = await req.json();
    const redis = getRedis();
    await redis.set(KV_KEYS.watchlist, notes);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
