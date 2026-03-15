'use client';
import { useState, useEffect, useRef } from 'react';

export default function Watchlist() {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch('/api/watchlist')
      .then((r) => r.json())
      .then((d) => setNotes(d.notes || ''))
      .catch(() => {});
  }, []);

  const handleChange = (val: string) => {
    setNotes(val);
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(async () => {
      setSaving(true);
      try {
        await fetch('/api/watchlist', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes: val }),
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } finally {
        setSaving(false);
      }
    }, 800);
  };

  return (
    <div className="card" style={{ margin: '16px 24px 32px' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '11px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
          Watchlist
        </span>
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', color: 'var(--text-tertiary)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {saving ? 'Saving...' : saved ? 'Saved ✓' : 'Auto-saves'}
        </span>
      </div>
      <textarea
        value={notes}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Track deals, next steps, or anything you want to keep an eye on..."
        style={{
          width: '100%',
          minHeight: '120px',
          padding: '16px',
          border: 'none',
          outline: 'none',
          resize: 'vertical',
          fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
          fontSize: '14px',
          color: 'var(--text-primary)',
          lineHeight: '1.6',
          background: 'transparent',
        }}
      />
    </div>
  );
}
