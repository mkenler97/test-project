import { NextResponse } from 'next/server';
import { fetchDealContacts, fetchDealCompany, fetchDealActivities } from '@/lib/hubspot';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const [contacts, companyName, activities] = await Promise.all([
      fetchDealContacts(id),
      fetchDealCompany(id),
      fetchDealActivities(id),
    ]);

    return NextResponse.json({ contacts, companyName, activities });
  } catch (err) {
    console.error('[/api/deal-detail]', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
