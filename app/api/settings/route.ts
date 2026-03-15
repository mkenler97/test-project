import { NextResponse } from 'next/server';
import { getRedis, KV_KEYS } from '@/lib/redis';

export const dynamic = 'force-dynamic';

const DEFAULT_QUOTA = 300000;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));
  const quarter = parseInt(searchParams.get('quarter') || '1');

  try {
    const redis = getRedis();
    const quota = await redis.get<number>(KV_KEYS.quota(year, quarter));
    return NextResponse.json({ quota: quota ?? DEFAULT_QUOTA });
  } catch {
    return NextResponse.json({ quota: DEFAULT_QUOTA });
  }
}

export async function PUT(req: Request) {
  try {
    const { year, quarter, quota } = await req.json();
    const redis = getRedis();
    await redis.set(KV_KEYS.quota(year, quarter), quota);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
