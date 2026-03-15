export type ForecastCategory = 'Commit' | 'Likely' | 'Upside' | null;

export type DealStage =
  | '55426738'  // Not Yet Qualified
  | '44043869'  // Discovery
  | '44043870'  // Demo
  | '1300469942' // Scoping/Technical Validation
  | '44043872'  // Proposal & Business Validation
  | '44043873'  // Negotiation
  | '44043874'  // Closed Won
  | '44043875'; // Closed Lost

export const STAGE_LABELS: Record<string, string> = {
  '55426738': 'Not Yet Qualified',
  '44043869': 'Discovery',
  '44043870': 'Demo',
  '1300469942': 'Scoping / Technical Validation',
  '44043872': 'Proposal & Business Validation',
  '44043873': 'Negotiation',
  '44043874': 'Closed Won',
  '44043875': 'Closed Lost',
};

export const LATE_STAGE_IDS = ['1300469942', '44043872', '44043873'];
export const CLOSED_WON_ID = '44043874';
export const CLOSED_LOST_ID = '44043875';
export const HUBSPOT_OWNER_ID = '77012229';
export const PIPELINE_ID = '17337165';
export const HUBSPOT_PORTAL_ID = '21510907';

export interface Deal {
  id: string;
  dealname: string;
  dealstage: string;
  amount: number | null;
  closedate: string | null;
  notes_last_updated: string | null;
  hs_lastmodifieddate: string | null;
  hubspot_owner_id: string;
  pipeline: string;
  // computed
  forecastCategory?: ForecastCategory;
  daysInStage?: number;
}

export interface Contact {
  id: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  jobtitle?: string;
  company?: string;
}

export interface DealDetail extends Deal {
  contacts: Contact[];
  companyName?: string;
  notes: ActivityItem[];
  emails: ActivityItem[];
  calls: ActivityItem[];
  meetings: ActivityItem[];
  tasks: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  type: 'note' | 'email' | 'call' | 'meeting' | 'task';
  timestamp: string;
  body?: string;
  subject?: string;
  outcome?: string;
}

export interface AISummary {
  bullets: string[];
  generatedAt: string;
  sources: {
    hubspot: boolean;
    gmail: boolean;
    slack: boolean;
  };
}

export interface QuarterConfig {
  year: number;
  quarter: 1 | 2 | 3 | 4;
}

export function getQuarterDateRange(year: number, quarter: 1 | 2 | 3 | 4): { start: Date; end: Date } {
  const starts = [0, 3, 6, 9];
  const ends = [2, 5, 8, 11];
  const start = new Date(year, starts[quarter - 1], 1);
  const endMonth = ends[quarter - 1];
  const end = new Date(year, endMonth + 1, 0); // last day of month
  return { start, end };
}

export function getCurrentQuarter(): 1 | 2 | 3 | 4 {
  const month = new Date().getMonth();
  if (month < 3) return 1;
  if (month < 6) return 2;
  if (month < 9) return 3;
  return 4;
}

export function formatCurrency(amount: number | null): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
}

export function daysSince(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function relativeTime(dateStr: string | null): string {
  const days = daysSince(dateStr);
  if (days == null) return '—';
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}
