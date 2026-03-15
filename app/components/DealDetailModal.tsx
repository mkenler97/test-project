'use client';
import { useEffect, useState } from 'react';
import { Deal, Contact, ActivityItem, AISummary, formatCurrency, relativeTime, HUBSPOT_PORTAL_ID, STAGE_LABELS } from '@/lib/types';
import StagePill from './StagePill';

interface Props {
  deal: Deal | null;
  onClose: () => void;
}

interface DetailData {
  contacts: Contact[];
  companyName?: string;
  activities: ActivityItem[];
}

const BULLET_PREFIXES = [
  'DEAL STATUS',
  'LAST TOUCHPOINT',
  'KEY CONTACTS & CHAMPION',
  'NEXT STEPS',
  'RISK FLAGS',
];

export default function DealDetailModal({ deal, onClose }: Props) {
  const [detail, setDetail] = useState<DetailData | null>(null);
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!deal) return;
    setDetail(null);
    setSummary(null);
    setSummaryError('');

    setDetailLoading(true);
    fetch(`/api/deal-detail/${deal.id}`)
      .then((r) => r.json())
      .then((d) => setDetail(d))
      .catch(() => setDetail({ contacts: [], activities: [] }))
      .finally(() => setDetailLoading(false));
  }, [deal?.id]);

  const generateSummary = async () => {
    if (!deal) return;
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const dealParam = encodeURIComponent(JSON.stringify({
        dealname: deal.dealname,
        dealstage: STAGE_LABELS[deal.dealstage] || deal.dealstage,
        amount: deal.amount,
        closedate: deal.closedate,
        notes_last_updated: deal.notes_last_updated,
      }));
      const res = await fetch(`/api/deal-summary/${deal.id}?deal=${dealParam}`);
      if (!res.ok) throw new Error('Summary generation failed');
      const data: AISummary = await res.json();
      setSummary(data);
    } catch (err) {
      setSummaryError(String(err));
    } finally {
      setSummaryLoading(false);
    }
  };

  if (!deal) return null;

  const hubspotUrl = `https://app.hubspot.com/contacts/${HUBSPOT_PORTAL_ID}/record/0-3/${deal.id}`;
  const closeDate = deal.closedate ? new Date(deal.closedate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
      onClick={onClose}
    >
      <div
        style={{ background: '#fff', border: '1px solid var(--border)', width: '100%', maxWidth: '720px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', background: 'var(--dark-surface)', position: 'sticky', top: 0, zIndex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h2 style={{ color: '#fff', fontSize: '20px', marginBottom: '8px', marginTop: 0 }}>{deal.dealname}</h2>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'Georgia, serif', fontSize: '18px', color: '#00ff64' }}>{formatCurrency(deal.amount)}</span>
                <StagePill stageId={deal.dealstage} />
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', color: '#a5aab6', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Close: {closeDate}</span>
                <a href={hubspotUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                  style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', color: '#00ff64', textDecoration: 'none', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Open in HubSpot →
                </a>
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#a5aab6', fontSize: '20px', cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>✕</button>
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          {/* Contacts */}
          {detailLoading ? (
            <div style={{ height: '60px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="spinner" /><span style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>Loading deal data...</span>
            </div>
          ) : detail?.contacts?.length ? (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Contacts{detail.companyName ? ` — ${detail.companyName}` : ''}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {detail.contacts.map((c) => (
                  <div key={c.id} style={{ padding: '8px 12px', border: '1px solid var(--border)', background: 'var(--tint-bg)' }}>
                    <div style={{ fontWeight: 500, fontSize: '13px' }}>{c.firstname} {c.lastname}</div>
                    {c.jobtitle && <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{c.jobtitle}</div>}
                    {c.email && <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontFamily: "'DM Mono', monospace" }}>{c.email}</div>}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* AI Summary */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                AI Deal Summary
              </div>
              <button onClick={generateSummary} disabled={summaryLoading} className="btn-primary" style={{ padding: '4px 12px', fontSize: '10px' }}>
                {summaryLoading ? 'Generating...' : summary ? 'Regenerate' : 'Generate Summary'}
              </button>
            </div>

            {summaryLoading && (
              <div style={{ padding: '16px', border: '1px solid var(--border)', background: 'var(--tint-bg)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="spinner" />
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Analyzing HubSpot, Gmail, and Slack activity...</span>
              </div>
            )}

            {summaryError && (
              <div style={{ padding: '12px', border: '1px solid #fecaca', background: '#fff5f5', fontSize: '12px', color: '#b91c1c' }}>
                {summaryError}
              </div>
            )}

            {summary && !summaryLoading && (
              <div style={{ border: '1px solid var(--border)', background: 'var(--tint-bg)' }}>
                {summary.bullets.map((bullet, i) => (
                  <div key={i} style={{ padding: '12px 16px', borderBottom: i < summary.bullets.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', gap: '12px' }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--green-primary)', minWidth: '130px', paddingTop: '2px' }}>
                      {BULLET_PREFIXES[i] || `Point ${i + 1}`}
                    </span>
                    <span style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-primary)' }}>{bullet}</span>
                  </div>
                ))}
                <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', color: 'var(--text-tertiary)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Sources:</span>
                  {[
                    { label: 'HubSpot', ok: summary.sources.hubspot },
                    { label: 'Gmail', ok: summary.sources.gmail },
                    { label: 'Slack', ok: summary.sources.slack },
                  ].map((s) => (
                    <span key={s.label} style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', letterSpacing: '0.06em', textTransform: 'uppercase', color: s.ok ? 'var(--green-primary)' : 'var(--text-tertiary)' }}>
                      {s.ok ? '✓' : '○'} {s.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          {detail?.activities?.length ? (
            <div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Recent Activity
              </div>
              <div style={{ border: '1px solid var(--border)' }}>
                {detail.activities.slice(0, 8).map((a, i) => (
                  <div key={a.id} style={{ padding: '10px 16px', borderBottom: i < Math.min(7, detail.activities.length - 1) ? '1px solid var(--border)' : 'none', display: 'flex', gap: '12px' }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-tertiary)', minWidth: '50px', paddingTop: '2px' }}>
                      {a.type}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontFamily: "'DM Mono', monospace", marginBottom: '2px' }}>
                        {relativeTime(a.timestamp)}
                      </div>
                      {a.subject && <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '2px' }}>{a.subject}</div>}
                      {a.outcome && <div style={{ fontSize: '12px', color: 'var(--green-primary)' }}>{a.outcome}</div>}
                      {a.body && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{a.body}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : !detailLoading ? (
            <div style={{ padding: '16px', border: '1px solid var(--border)', background: 'var(--tint-bg)', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '12px', fontFamily: "'DM Mono', monospace", letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              No activity logged
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
