'use client';
import { useState } from 'react';

interface Props {
  onUpdate: () => Promise<void>;
  lastUpdated: Date | null;
}

export default function UpdateButton({ onUpdate, lastUpdated }: Props) {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const handleUpdate = async () => {
    setLoading(true);
    try {
      await onUpdate();
      const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      setToast(`Data refreshed at ${time}`);
      setTimeout(() => setToast(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const lastUpdatedStr = lastUpdated
    ? `Updated ${lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    : '';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      {lastUpdatedStr && (
        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', color: '#a5aab6', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {lastUpdatedStr}
        </span>
      )}
      <button
        onClick={handleUpdate}
        disabled={loading}
        className="btn-accent"
        style={{ display: 'flex', alignItems: 'center', gap: '6px', opacity: loading ? 0.7 : 1 }}
      >
        {loading ? <span className="spinner" /> : <span>↻</span>}
        <span>Update</span>
      </button>

      {toast && (
        <div style={{
          position: 'fixed', bottom: '24px', right: '24px',
          background: 'var(--dark-surface)', color: '#fff',
          padding: '12px 20px', border: '1px solid var(--border)',
          fontFamily: "'DM Mono', monospace", fontSize: '11px', letterSpacing: '0.06em',
          zIndex: 1000, animation: 'fadeIn 0.2s ease',
        }}>
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
