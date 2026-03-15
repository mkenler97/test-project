'use client';
import { ForecastCategory } from '@/lib/types';

interface Props {
  value: ForecastCategory;
  onChange: (v: ForecastCategory) => void;
  disabled?: boolean;
}

const OPTIONS: { label: string; value: ForecastCategory }[] = [
  { label: '— None —', value: null },
  { label: 'Commit', value: 'Commit' },
  { label: 'Likely', value: 'Likely' },
  { label: 'Upside', value: 'Upside' },
];

const COLORS: Record<string, string> = {
  Commit: '#00e676',
  Likely: '#008c44',
  Upside: '#EEFF8C',
};

export default function ForecastDropdown({ value, onChange, disabled }: Props) {
  return (
    <select
      value={value || ''}
      disabled={disabled}
      onChange={(e) => onChange((e.target.value || null) as ForecastCategory)}
      onClick={(e) => e.stopPropagation()}
      style={{
        padding: '3px 8px',
        border: '1px solid var(--border)',
        background: value ? COLORS[value] || '#f0f0f0' : '#f8f8f8',
        color: value === 'Upside' ? '#000d05' : value ? '#fff' : 'var(--text-secondary)',
        fontFamily: "'DM Mono', monospace",
        fontSize: '10px',
        fontWeight: 500,
        letterSpacing: '0.05em',
        cursor: disabled ? 'not-allowed' : 'pointer',
        outline: 'none',
        appearance: 'none',
        WebkitAppearance: 'none',
        minWidth: '90px',
      }}
    >
      {OPTIONS.map((o) => (
        <option key={String(o.value)} value={o.value || ''}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
