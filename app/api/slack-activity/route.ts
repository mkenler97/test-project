import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q');

  if (!query) return NextResponse.json({ messages: [], error: null });

  try {
    const res = await fetch(
      `https://slack.com/api/search.messages?query=${encodeURIComponent(query)}&count=10&sort=timestamp`,
      {
        headers: {
          Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await res.json();

    if (!data.ok) {
      return NextResponse.json({ messages: [], error: `Slack: ${data.error}` });
    }

    const messages = (data.messages?.matches || []).map((m: Record<string, unknown>) => ({
      id: m.iid,
      text: (m.text as string)?.slice(0, 300),
      username: m.username,
      channel: (m.channel as Record<string, string>)?.name,
      ts: m.ts,
      permalink: m.permalink,
    }));

    return NextResponse.json({ messages });
  } catch (err) {
    console.error('[/api/slack-activity]', err);
    return NextResponse.json({ messages: [], error: 'Slack unavailable' });
  }
}
