'use client';
import { useState } from 'react';
import { Deal, ForecastCategory, formatCurrency, daysSince, relativeTime, LATE_STAGE_IDS } from '@/lib/types';
import StagePill from './StagePill';
import ForecastDropdown from './ForecastDropdown';

interface Props {
  deals: Deal[];
  onClickDeal: (deal: Deal) => void;
  onForecastChange: (dealId: string, category: ForecastCategory) => void;
}

const GROUPS: { label: string; category: ForecastCategory | 'Uncategorized'; color: string }[] = [
  { label: 'Commit', category: 'Commit', color: '#00e676' },
  { label: 'Likely', category: 'Likely', color: '#008c44' },
  { label: 'Upside', category: 'Upside', color: '#EEFF8C' },
  { label: 'Uncategorized', category: 'Uncategorized', color: '#d4e8da' },
];

function DealRow({ deal, onClickDeal, onForecastChange }: { deal: Deal; onClickDeal: (d: Deal) => void; onForecastChange: (id: string, cat: ForecastCategory) => void }) {
  const days = daysSince(deal.notes_last_updated);
  const isStale = days !== null && days > 7;
  const closeDateStr = deal.closedate ? new Date(deal.closedate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : '—';

  return (
    <tr onClick={() => onClickDeal(deal)}>
      <td style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
        {isStale && <span className="stale-dot" title={`${days} days since last activity`} />}
        {deal.dealname}
      </td>
      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: '12px' }}>{formatCurrency(deal.amount)}</td>
      <td><StagePill stageId={deal.dealstage} /></td>
      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', color: 'var(--text-secondary)' }}>{closeDateStr}</td>
      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', color: isStale ? '#b91c1c' : 'var(--text-secondary)' }}>
        {relativeTime(deal.notes_last_updated)}
      </td>
      <td onClick={(e) => e.stopPropagation()}>
        <ForecastDropdown
          value={deal.forecastCategory || null}
          onChange={(cat) => onForecastChange(deal.id, cat)}
        />
      </td>
    </tr>
  );
}

export default function FocusDealsTable({ deals, onClickDeal, onForecastChange }: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const lateDeals = deals.filter((d) => LATE_STAGE_IDS.includes(d.dealstage));
  const totalARR = lateDeals.reduce((sum, d) => sum + (d.amount || 0), 0);

  if (lateDeals.length === 0) {
    return (
      <div className="card" style={{ margin: '16px 24px', padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          No focus deals in this period
        </span>
      </div>
    );
  }

  return (
    <div className="card" style={{ margin: '16px 24px' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
          Focus Deals — Late Stage
        </span>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', color: 'var(--green-primary)' }}>
          {formatCurrency(totalARR)} pipeline
        </span>
      </div>

      {GROUPS.map((group) => {
        const groupDeals = lateDeals.filter((d) =>
          group.category === 'Uncategorized'
            ? !d.forecastCategory
            : d.forecastCategory === group.category
        );
        if (groupDeals.length === 0) return null;

        const isCollapsed = collapsed[group.label];
        const groupARR = groupDeals.reduce((sum, d) => sum + (d.amount || 0), 0);

        return (
          <div key={group.label}>
            <div
              style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', background: 'var(--tint-bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => setCollapsed((c) => ({ ...c, [group.label]: !isCollapsed }))}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '10px', height: '10px', background: group.color, display: 'inline-block', border: group.color === '#EEFF8C' ? '1px solid #ccc' : 'none' }} />
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {group.label}
                </span>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', color: 'var(--text-tertiary)', background: '#f0f0f0', padding: '1px 6px' }}>
                  {groupDeals.length}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', color: 'var(--text-secondary)' }}>
                  {formatCurrency(groupARR)}
                </span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>{isCollapsed ? '▶' : '▼'}</span>
              </div>
            </div>

            {!isCollapsed && (
              <table>
                <thead>
                  <tr>
                    <th>Deal Name</th>
                    <th>Amount</th>
                    <th>Stage</th>
                    <th>Close Date</th>
                    <th>Last Activity</th>
                    <th>Forecast</th>
                  </tr>
                </thead>
                <tbody>
                  {groupDeals.map((deal) => (
                    <DealRow key={deal.id} deal={deal} onClickDeal={onClickDeal} onForecastChange={onForecastChange} />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        );
      })}
    </div>
  );
}
