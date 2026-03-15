import { NextResponse } from 'next/server';
import { fetchDeals } from '@/lib/hubspot';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const deals = await fetchDeals();
    return NextResponse.json({ deals });
  } catch (err) {
    console.error('[/api/deals]', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
