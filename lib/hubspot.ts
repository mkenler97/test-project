import { Deal, Contact, ActivityItem, HUBSPOT_OWNER_ID, PIPELINE_ID } from './types';

const BASE = 'https://api.hubapi.com';

function headers() {
  return {
    Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchDeals(): Promise<Deal[]> {
  const properties = [
    'dealname', 'dealstage', 'amount', 'closedate',
    'notes_last_updated', 'hs_lastmodifieddate',
    'hubspot_owner_id', 'pipeline', 'hs_date_entered_' + '1300469942',
  ].join(',');

  const filterGroups = [
    {
      filters: [
        { propertyName: 'hubspot_owner_id', operator: 'EQ', value: HUBSPOT_OWNER_ID },
        { propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_ID },
      ],
    },
  ];

  let deals: Deal[] = [];
  let after: string | undefined;

  do {
    const body: Record<string, unknown> = {
      filterGroups,
      properties: properties.split(','),
      limit: 100,
    };
    if (after) body.after = after;

    const res = await fetch(`${BASE}/crm/v3/objects/deals/search`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HubSpot deals fetch failed: ${res.status} ${text}`);
    }

    const data = await res.json();
    const page: Deal[] = data.results.map((r: Record<string, unknown>) => {
      const p = r.properties as Record<string, string>;
      return {
        id: r.id as string,
        dealname: p.dealname || 'Untitled Deal',
        dealstage: p.dealstage || '',
        amount: p.amount ? parseFloat(p.amount) : null,
        closedate: p.closedate || null,
        notes_last_updated: p.notes_last_updated || null,
        hs_lastmodifieddate: p.hs_lastmodifieddate || null,
        hubspot_owner_id: p.hubspot_owner_id || '',
        pipeline: p.pipeline || '',
      };
    });

    deals = deals.concat(page);
    after = data.paging?.next?.after;
  } while (after);

  return deals;
}

export async function fetchDealContacts(dealId: string): Promise<Contact[]> {
  const res = await fetch(
    `${BASE}/crm/v3/objects/deals/${dealId}/associations/contacts`,
    { headers: headers() }
  );
  if (!res.ok) return [];

  const data = await res.json();
  const ids: string[] = data.results.map((r: { id: string }) => r.id);
  if (ids.length === 0) return [];

  const contactRes = await fetch(`${BASE}/crm/v3/objects/contacts/batch/read`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      inputs: ids.map((id) => ({ id })),
      properties: ['firstname', 'lastname', 'email', 'jobtitle', 'company'],
    }),
  });

  if (!contactRes.ok) return [];
  const contactData = await contactRes.json();
  return contactData.results.map((r: Record<string, unknown>) => {
    const p = r.properties as Record<string, string>;
    return {
      id: r.id as string,
      firstname: p.firstname,
      lastname: p.lastname,
      email: p.email,
      jobtitle: p.jobtitle,
      company: p.company,
    };
  });
}

export async function fetchDealCompany(dealId: string): Promise<string | undefined> {
  const res = await fetch(
    `${BASE}/crm/v3/objects/deals/${dealId}/associations/companies`,
    { headers: headers() }
  );
  if (!res.ok) return undefined;

  const data = await res.json();
  if (!data.results?.length) return undefined;

  const companyRes = await fetch(
    `${BASE}/crm/v3/objects/companies/${data.results[0].id}?properties=name`,
    { headers: headers() }
  );
  if (!companyRes.ok) return undefined;
  const company = await companyRes.json();
  return company.properties?.name;
}

export async function fetchDealActivities(dealId: string): Promise<ActivityItem[]> {
  const activities: ActivityItem[] = [];

  // Fetch notes
  try {
    const notesRes = await fetch(
      `${BASE}/crm/v3/objects/deals/${dealId}/associations/notes`,
      { headers: headers() }
    );
    if (notesRes.ok) {
      const notesData = await notesRes.json();
      const noteIds: string[] = notesData.results?.map((r: { id: string }) => r.id) || [];
      if (noteIds.length > 0) {
        const batchRes = await fetch(`${BASE}/crm/v3/objects/notes/batch/read`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({
            inputs: noteIds.slice(0, 20).map((id) => ({ id })),
            properties: ['hs_note_body', 'hs_timestamp'],
          }),
        });
        if (batchRes.ok) {
          const batchData = await batchRes.json();
          for (const r of batchData.results) {
            activities.push({
              id: r.id,
              type: 'note',
              timestamp: r.properties.hs_timestamp || r.createdAt,
              body: r.properties.hs_note_body,
            });
          }
        }
      }
    }
  } catch {}

  // Fetch emails
  try {
    const emailsRes = await fetch(
      `${BASE}/crm/v3/objects/deals/${dealId}/associations/emails`,
      { headers: headers() }
    );
    if (emailsRes.ok) {
      const emailsData = await emailsRes.json();
      const emailIds: string[] = emailsData.results?.map((r: { id: string }) => r.id) || [];
      if (emailIds.length > 0) {
        const batchRes = await fetch(`${BASE}/crm/v3/objects/emails/batch/read`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({
            inputs: emailIds.slice(0, 10).map((id) => ({ id })),
            properties: ['hs_email_subject', 'hs_email_text', 'hs_timestamp'],
          }),
        });
        if (batchRes.ok) {
          const batchData = await batchRes.json();
          for (const r of batchData.results) {
            activities.push({
              id: r.id,
              type: 'email',
              timestamp: r.properties.hs_timestamp || r.createdAt,
              subject: r.properties.hs_email_subject,
              body: r.properties.hs_email_text?.slice(0, 500),
            });
          }
        }
      }
    }
  } catch {}

  // Fetch calls
  try {
    const callsRes = await fetch(
      `${BASE}/crm/v3/objects/deals/${dealId}/associations/calls`,
      { headers: headers() }
    );
    if (callsRes.ok) {
      const callsData = await callsRes.json();
      const callIds: string[] = callsData.results?.map((r: { id: string }) => r.id) || [];
      if (callIds.length > 0) {
        const batchRes = await fetch(`${BASE}/crm/v3/objects/calls/batch/read`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({
            inputs: callIds.slice(0, 10).map((id) => ({ id })),
            properties: ['hs_call_body', 'hs_timestamp', 'hs_call_outcome'],
          }),
        });
        if (batchRes.ok) {
          const batchData = await batchRes.json();
          for (const r of batchData.results) {
            activities.push({
              id: r.id,
              type: 'call',
              timestamp: r.properties.hs_timestamp || r.createdAt,
              body: r.properties.hs_call_body,
              outcome: r.properties.hs_call_outcome,
            });
          }
        }
      }
    }
  } catch {}

  // Sort by timestamp descending
  return activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
