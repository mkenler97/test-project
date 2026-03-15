import { NextResponse } from 'next/server';
import { getRedis, KV_KEYS } from '@/lib/redis';
import { ForecastCategory } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const redis = getRedis();
    const data = await redis.get<Record<string, ForecastCategory>>(KV_KEYS.forecastCategories);
    return NextResponse.json(data || {});
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { dealId, category } = body as { dealId: string; category: ForecastCategory };

    const redis = getRedis();
    const existing = (await redis.get<Record<string, ForecastCategory>>(KV_KEYS.forecastCategories)) || {};

    if (category === null) {
      delete existing[dealId];
    } else {
      existing[dealId] = category;
    }

    await redis.set(KV_KEYS.forecastCategories, existing);
    return NextResponse.json({ ok: true, categories: existing });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
