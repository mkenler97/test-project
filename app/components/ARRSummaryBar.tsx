'use client';
import { useState } from 'react';
import { Deal, formatCurrency, CLOSED_WON_ID, ForecastCategory } from '@/lib/types';

interface Props {
  deals: Deal[];
  quota: number;
  year: number;
  quarter: number;
  onQuotaChange: (quota: number) => void;
}

export default function ARRSummaryBar({ deals, quota, year, quarter, onQuotaChange }: Props) {
  const [editingQuota, setEditingQuota] = useState(false);
  const [quotaInput, setQuotaInput] = useState(String(quota));

  const closedWon = deals
    .filter((d) => d.dealstage === CLOSED_WON_ID)
    .reduce((sum, d) => sum + (d.amount || 0), 0);

  const byCategory = (cat: ForecastCategory) =>
    deals
      .filter((d) => d.forecastCategory === cat && d.dealstage !== CLOSED_WON_ID)
      .reduce((sum, d) => sum + (d.amount || 0), 0);

  const commit = byCategory('Commit');
  const likely = byCategory('Likely');
  const upside = byCategory('Upside');
  const gap = Math.max(0, quota - closedWon - commit);

  const pctClosed = Math.min(100, (closedWon / quota) * 100);
  const pctCommit = Math.min(100 - pctClosed, (commit / quota) * 100);
  const pctLikely = Math.min(100 - pctClosed - pctCommit, (likely / quota) * 100);

  const saveQuota = async () => {
    const val = parseInt(quotaInput.replace(/[^0-9]/g, ''));
    if (!isNaN(val) && val > 0) {
      onQuotaChange(val);
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, quarter, quota: val }),
      });
    }
    setEditingQuota(false);
  };

  const metrics = [
    { label: 'Quota', value: formatCurrency(quota), color: 'var(--text-primary)' },
    { label: 'Closed Won', value: formatCurrency(closedWon), color: '#00e676' },
    { label: 'Commit', value: formatCurrency(commit), color: '#008c44' },
    { label: 'Likely', value: formatCurrency(likely), color: '#CCFFE0' },
    { label: 'Upside', value: formatCurrency(upside), color: '#EEFF8C' },
    { label: 'Gap to Quota', value: formatCurrency(gap), color: gap === 0 ? '#00e676' : '#ef4444' },
  ];

  return (
    <div style={{ borderBottom: '1px solid var(--border)', background: 'var(--dark-surface)', padding: '16px 24px' }}>
      {/* Metrics row */}
      <div style={{ display: 'flex', gap: '32px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
        {metrics.map((m) => (
          <div key={m.label} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '10px', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#a5aab6' }}>
                {m.label}
              </span>
              {m.label === 'Quota' && (
                <button
                  onClick={() => { setEditingQuota(true); setQuotaInput(String(quota)); }}
                  style={{ background: 'none', border: 'none', color: '#a5aab6', cursor: 'pointer', fontSize: '11px', padding: '0 2px' }}
                  title="Edit quota"
                >⚙</button>
              )}
            </div>
            {editingQuota && m.label === 'Quota' ? (
              <div style={{ display: 'flex', gap: '4px' }}>
                <input
                  value={quotaInput}
                  onChange={(e) => setQuotaInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveQuota(); if (e.key === 'Escape') setEditingQuota(false); }}
                  style={{ width: '90px', padding: '2px 4px', background: '#1a2035', border: '1px solid var(--border)', color: '#fff', fontFamily: 'inherit', fontSize: '14px' }}
                  autoFocus
                />
                <button onClick={saveQuota} style={{ background: 'var(--green-primary)', border: 'none', color: '#fff', padding: '2px 6px', cursor: 'pointer', fontSize: '11px' }}>✓</button>
              </div>
            ) : (
              <span style={{ fontFamily: 'Georgia, serif', fontSize: '18px', fontWeight: 400, color: m.color }}>
                {m.value}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ position: 'relative', height: '8px', background: '#1a2035', width: '100%' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${pctClosed}%`, background: '#00e676', transition: 'width 0.4s ease' }} />
        <div style={{ position: 'absolute', left: `${pctClosed}%`, top: 0, height: '100%', width: `${pctCommit}%`, background: '#008c44', transition: 'width 0.4s ease' }} />
        <div style={{ position: 'absolute', left: `${pctClosed + pctCommit}%`, top: 0, height: '100%', width: `${pctLikely}%`, background: '#CCFFE0', transition: 'width 0.4s ease' }} />
        {/* Quota line */}
        <div style={{ position: 'absolute', right: 0, top: '-4px', width: '2px', height: '16px', background: '#fff', opacity: 0.5 }} />
      </div>
      <div style={{ display: 'flex', gap: '16px', marginTop: '6px' }}>
        {[
          { label: 'Closed Won', color: '#00e676' },
          { label: 'Commit', color: '#008c44' },
          { label: 'Likely', color: '#CCFFE0' },
        ].map((l) => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <div style={{ width: '8px', height: '8px', background: l.color }} />
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', color: '#a5aab6', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
