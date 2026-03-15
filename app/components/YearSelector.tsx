'use client';

interface Props {
  year: number;
  onChange: (year: number) => void;
}

const YEARS = [2025, 2026, 2027];

export default function YearSelector({ year, onChange }: Props) {
  return (
    <div style={{ display: 'flex', gap: '0', borderBottom: '1px solid var(--border)' }}>
      {YEARS.map((y) => (
        <button
          key={y}
          onClick={() => onChange(y)}
          style={{
            padding: '10px 20px',
            background: y === year ? 'var(--dark-surface)' : 'transparent',
            color: y === year ? '#fff' : 'var(--text-secondary)',
            border: 'none',
            borderRight: '1px solid var(--border)',
            fontFamily: "'DM Mono', monospace",
            fontSize: '11px',
            fontWeight: 500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          {y}
        </button>
      ))}
    </div>
  );
}
