import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { fetchDealContacts, fetchDealCompany, fetchDealActivities } from '@/lib/hubspot';
import { getRedis, KV_KEYS } from '@/lib/redis';
import { AISummary, Deal } from '@/lib/types';

export const dynamic = 'force-dynamic';

const SYSTEM_PROMPT = `You are an AI sales assistant analyzing deal activity for an Account Executive. Given the deal details and activity history from HubSpot, Gmail, and Slack, generate exactly 5 concise bullet points:

1. DEAL STATUS: Current stage, time in stage, and deal trajectory
2. LAST TOUCHPOINT: Most recent meaningful interaction (source, date, what happened)
3. KEY CONTACTS & CHAMPION: Main stakeholders on the prospect side, likely champion/decision maker
4. NEXT STEPS: What should happen next to advance this deal
5. RISK FLAGS: Any concerns — stale activity, stuck in stage, champion quiet, competing priorities

Be specific with names, dates, and actions. Be direct and concise — each bullet should be 1-2 sentences max. If data is limited for a category, say so honestly.`;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const forceRefresh = searchParams.get('refresh') === '1';

  // Check cache
  const today = new Date().toISOString().split('T')[0];
  const cacheKey = KV_KEYS.dealSummary(id, today);

  try {
    const redis = getRedis();
    if (!forceRefresh) {
      const cached = await redis.get<AISummary>(cacheKey);
      if (cached) return NextResponse.json(cached);
    }
  } catch {
    // Redis unavailable — proceed without cache
  }

  // Parse deal context from query params (passed by client)
  let deal: Partial<Deal> = {};
  try {
    const dealJson = searchParams.get('deal');
    if (dealJson) deal = JSON.parse(dealJson);
  } catch {}

  // Fetch all context in parallel
  const [contacts, companyName, activities] = await Promise.all([
    fetchDealContacts(id).catch(() => []),
    fetchDealCompany(id).catch(() => undefined),
    fetchDealActivities(id).catch(() => []),
  ]);

  // Fetch Gmail
  let gmailMessages: unknown[] = [];
  let gmailError: string | null = null;
  try {
    const gmailQuery = [companyName, ...contacts.slice(0, 2).map((c) => c.email)].filter(Boolean).join(' OR ');
    if (gmailQuery) {
      const gmailRes = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/gmail-activity?q=${encodeURIComponent(gmailQuery)}`
      );
      const gmailData = await gmailRes.json();
      gmailMessages = gmailData.messages || [];
      gmailError = gmailData.error || null;
    }
  } catch {
    gmailError = 'Gmail unavailable';
  }

  // Fetch Slack
  let slackMessages: unknown[] = [];
  let slackError: string | null = null;
  try {
    const slackQuery = [companyName, deal.dealname].filter(Boolean).join(' OR ');
    if (slackQuery) {
      const slackRes = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/slack-activity?q=${encodeURIComponent(slackQuery)}`
      );
      const slackData = await slackRes.json();
      slackMessages = slackData.messages || [];
      slackError = slackData.error || null;
    }
  } catch {
    slackError = 'Slack unavailable';
  }

  // Build prompt context
  const context = `
DEAL: ${deal.dealname || id}
Stage: ${deal.dealstage || 'Unknown'}
Amount: ${deal.amount ? `$${deal.amount.toLocaleString()}` : 'Unknown'}
Close Date: ${deal.closedate || 'Unknown'}
Last Activity (HubSpot): ${deal.notes_last_updated || 'Unknown'}
Company: ${companyName || 'Unknown'}

CONTACTS:
${contacts.map((c) => `- ${c.firstname} ${c.lastname} (${c.jobtitle || 'Unknown title'}) <${c.email}>`).join('\n') || 'No contacts found'}

HUBSPOT ACTIVITIES (most recent first):
${activities.slice(0, 10).map((a) => `[${a.type.toUpperCase()}] ${a.timestamp}: ${a.subject || a.outcome || ''} ${a.body?.slice(0, 200) || ''}`).join('\n') || 'No activity found'}

GMAIL EMAILS (${gmailError ? gmailError : `${gmailMessages.length} found`}):
${(gmailMessages as Array<{ date: string; from: string; subject: string; snippet: string }>).slice(0, 5).map((m) => `[${m.date}] From: ${m.from} | Subject: ${m.subject} | ${m.snippet}`).join('\n') || (gmailError || 'No emails found')}

SLACK MESSAGES (${slackError ? slackError : `${slackMessages.length} found`}):
${(slackMessages as Array<{ ts: string; username: string; channel: string; text: string }>).slice(0, 5).map((m) => `[${new Date(parseFloat(m.ts as string) * 1000).toLocaleDateString()}] @${m.username} in #${m.channel}: ${m.text}`).join('\n') || (slackError || 'No messages found')}
`.trim();

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: context }],
    });

    const text = message.content[0].type === 'text' ? message.content[0].text : '';
    const bullets = text
      .split('\n')
      .filter((line) => line.trim().match(/^[1-5]\.|^[-•]/))
      .map((line) => line.replace(/^[1-5]\.\s*/, '').replace(/^[-•]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 5);

    const summary: AISummary = {
      bullets: bullets.length >= 3 ? bullets : text.split('\n').filter(Boolean).slice(0, 5),
      generatedAt: new Date().toISOString(),
      sources: {
        hubspot: activities.length > 0,
        gmail: gmailMessages.length > 0,
        slack: slackMessages.length > 0,
      },
    };

    // Cache for 24 hours
    try {
      const redis = getRedis();
      await redis.set(cacheKey, summary, { ex: 86400 });
    } catch {}

    return NextResponse.json(summary);
  } catch (err) {
    console.error('[/api/deal-summary]', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
