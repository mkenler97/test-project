import { NextResponse } from 'next/server';
import { google } from 'googleapis';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q');

  if (!query) return NextResponse.json({ messages: [], error: null });

  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    // Search last 90 days
    const after = Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60;
    const res = await gmail.users.messages.list({
      userId: 'me',
      q: `${query} after:${after}`,
      maxResults: 10,
    });

    const messages = res.data.messages || [];
    const details = await Promise.all(
      messages.slice(0, 8).map(async (m) => {
        const msg = await gmail.users.messages.get({
          userId: 'me',
          id: m.id!,
          format: 'metadata',
          metadataHeaders: ['Subject', 'From', 'Date'],
        });
        const headers = msg.data.payload?.headers || [];
        const get = (name: string) => headers.find((h) => h.name === name)?.value || '';
        return {
          id: m.id,
          subject: get('Subject'),
          from: get('From'),
          date: get('Date'),
          snippet: msg.data.snippet,
        };
      })
    );

    return NextResponse.json({ messages: details });
  } catch (err) {
    console.error('[/api/gmail-activity]', err);
    return NextResponse.json({ messages: [], error: 'Gmail unavailable' });
  }
}
