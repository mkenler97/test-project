'use client';
import { useState, useEffect, useCallback } from 'react';
import { Deal, ForecastCategory, getQuarterDateRange, getCurrentQuarter } from '@/lib/types';
import YearSelector from './components/YearSelector';
import QuarterToggle from './components/QuarterToggle';
import ARRSummaryBar from './components/ARRSummaryBar';
import NeedsAttentionTable from './components/NeedsAttentionTable';
import FocusDealsTable from './components/FocusDealsTable';
import Watchlist from './components/Watchlist';
import UpdateButton from './components/UpdateButton';
import DealDetailModal from './components/DealDetailModal';

export default function Home() {
  const [year, setYear] = useState(2026);
  const [quarter, setQuarter] = useState<1 | 2 | 3 | 4>(getCurrentQuarter());
  const [allDeals, setAllDeals] = useState<Deal[]>([]);
  const [forecastCategories, setForecastCategories] = useState<Record<string, ForecastCategory>>({});
  const [quota, setQuota] = useState(300000);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dealsRes, forecastRes, settingsRes] = await Promise.all([
        fetch('/api/deals'),
        fetch('/api/forecast'),
        fetch(`/api/settings?year=${year}&quarter=${quarter}`),
      ]);
      const dealsData = await dealsRes.json();
      const forecastData = await forecastRes.json();
      const settingsData = await settingsRes.json();

      if (dealsData.error) throw new Error(dealsData.error);

      setAllDeals(dealsData.deals || []);
      setForecastCategories(forecastData.error ? {} : forecastData);
      setQuota(settingsData.quota || 300000);
      setLastUpdated(new Date());
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [year, quarter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filter deals by selected quarter
  const { start, end } = getQuarterDateRange(year, quarter);
  const quarterDeals: Deal[] = allDeals
    .filter((d) => {
      if (!d.closedate) return false;
      const close = new Date(d.closedate);
      return close >= start && close <= end;
    })
    .map((d) => ({
      ...d,
      forecastCategory: forecastCategories[d.id] || null,
    }));

  const handleForecastChange = async (dealId: string, category: ForecastCategory) => {
    // Optimistic update
    setForecastCategories((prev) => {
      const next = { ...prev };
      if (category === null) delete next[dealId];
      else next[dealId] = category;
      return next;
    });
    await fetch('/api/forecast', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dealId, category }),
    });
  };

  const handleUpdate = async () => {
    await fetchData();
  };

  const handleQuotaChange = (newQuota: number) => {
    setQuota(newQuota);
  };

  const openDeal = (deal: Deal) => {
    setSelectedDeal({ ...deal, forecastCategory: forecastCategories[deal.id] || null });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#fff' }}>
      {/* Top nav */}
      <div style={{ background: 'var(--dark-surface)', borderBottom: '1px solid #1a2035' }}>
        <div style={{ padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
            <div style={{ padding: '16px 0', marginRight: '24px' }}>
              <h1 style={{ color: '#fff', fontSize: '16px', margin: 0, letterSpacing: '-0.01em' }}>
                Deal Command Center
              </h1>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: '9px', color: '#a5aab6', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: '2px' }}>
                Mike Kenler · AE
              </div>
            </div>
            <YearSelector year={year} onChange={(y) => setYear(y)} />
          </div>
          <UpdateButton onUpdate={handleUpdate} lastUpdated={lastUpdated} />
        </div>
        <div style={{ padding: '0 24px 12px' }}>
          <QuarterToggle quarter={quarter} onChange={setQuarter} />
        </div>
      </div>

      {/* ARR Summary Bar */}
      <ARRSummaryBar
        deals={quarterDeals}
        quota={quota}
        year={year}
        quarter={quarter}
        onQuotaChange={handleQuotaChange}
      />

      {/* Main content */}
      {loading ? (
        <div style={{ padding: '32px 24px' }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton" style={{ height: '44px', marginBottom: '4px', width: '100%' }} />
          ))}
        </div>
      ) : error ? (
        <div style={{ padding: '32px 24px' }}>
          <div style={{ padding: '16px', border: '1px solid #fecaca', background: '#fff5f5', color: '#b91c1c', fontFamily: "'DM Mono', monospace", fontSize: '11px', letterSpacing: '0.06em' }}>
            <strong>Error loading deals:</strong> {error}
            <br />
            <span style={{ color: 'var(--text-tertiary)', marginTop: '4px', display: 'block' }}>
              Make sure HUBSPOT_ACCESS_TOKEN is set in your environment variables.
            </span>
          </div>
        </div>
      ) : (
        <>
          <NeedsAttentionTable deals={quarterDeals} onClickDeal={openDeal} />
          <FocusDealsTable deals={quarterDeals} onClickDeal={openDeal} onForecastChange={handleForecastChange} />
          <Watchlist />
        </>
      )}

      {/* Deal Detail Modal */}
      <DealDetailModal deal={selectedDeal} onClose={() => setSelectedDeal(null)} />
    </div>
  );
}
