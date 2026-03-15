'use client';
import { Deal, formatCurrency, daysSince, CLOSED_WON_ID, CLOSED_LOST_ID } from '@/lib/types';
import StagePill from './StagePill';

interface Props {
  deals: Deal[];
  onClickDeal: (deal: Deal) => void;
}

export default function NeedsAttentionTable({ deals, onClickDeal }: Props) {
  const staleDeals = deals
    .filter((d) => {
      if (d.dealstage === CLOSED_WON_ID || d.dealstage === CLOSED_LOST_ID) return false;
      const days = daysSince(d.notes_last_updated);
      return days !== null && days > 7;
    })
    .sort((a, b) => {
      const da = daysSince(a.notes_last_updated) ?? 0;
      const db = daysSince(b.notes_last_updated) ?? 0;
      return db - da;
    });

  if (staleDeals.length === 0) return null;

  return (
    <div className="card" style={{ margin: '16px 24px', borderLeft: '3px solid #ef4444' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: '#fff5f5', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '14px' }}>⚠</span>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#b91c1c' }}>
          Needs Attention — {staleDeals.length} deal{staleDeals.length !== 1 ? 's' : ''} stale 7+ days
        </span>
      </div>
      <table>
        <thead>
          <tr>
            <th>Deal Name</th>
            <th>Amount</th>
            <th>Stage</th>
            <th>Days Stale</th>
            <th>Close Date</th>
            <th>Forecast</th>
          </tr>
        </thead>
        <tbody>
          {staleDeals.map((deal) => {
            const days = daysSince(deal.notes_last_updated);
            const closeDateStr = deal.closedate ? new Date(deal.closedate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
            return (
              <tr key={deal.id} onClick={() => onClickDeal(deal)}>
                <td style={{ fontWeight: 500 }}>{deal.dealname}</td>
                <td style={{ fontFamily: "'DM Mono', monospace", fontSize: '12px' }}>{formatCurrency(deal.amount)}</td>
                <td><StagePill stageId={deal.dealstage} /></td>
                <td>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="stale-dot" />
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', color: '#b91c1c', fontWeight: 600 }}>{days}d</span>
                  </span>
                </td>
                <td style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', color: 'var(--text-secondary)' }}>{closeDateStr}</td>
                <td>
                  {deal.forecastCategory ? (
                    <span className="pill" style={{ fontSize: '9px' }}>{deal.forecastCategory}</span>
                  ) : (
                    <span style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
