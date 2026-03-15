'use client';

interface Props {
  quarter: 1 | 2 | 3 | 4;
  onChange: (q: 1 | 2 | 3 | 4) => void;
}

const QUARTERS: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

export default function QuarterToggle({ quarter, onChange }: Props) {
  return (
    <div style={{ display: 'flex', gap: '0' }}>
      {QUARTERS.map((q) => (
        <button
          key={q}
          onClick={() => onChange(q)}
          style={{
            padding: '8px 16px',
            background: q === quarter ? 'var(--green-primary)' : 'transparent',
            color: q === quarter ? '#fff' : 'var(--text-secondary)',
            border: '1px solid var(--border)',
            borderLeft: q === 1 ? '1px solid var(--border)' : 'none',
            fontFamily: "'DM Mono', monospace",
            fontSize: '11px',
            fontWeight: 500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          Q{q}
        </button>
      ))}
    </div>
  );
}
