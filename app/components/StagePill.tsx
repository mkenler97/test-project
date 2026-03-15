import { STAGE_LABELS } from '@/lib/types';

const STAGE_COLORS: Record<string, { bg: string; color: string }> = {
  '55426738': { bg: '#f0f0f0', color: '#676c79' },
  '44043869': { bg: '#e8f4fd', color: '#1a6fa6' },
  '44043870': { bg: '#e8f4fd', color: '#1a6fa6' },
  '1300469942': { bg: '#EEFF8C', color: '#000d05' },
  '44043872': { bg: '#EEFF8C', color: '#000d05' },
  '44043873': { bg: '#fff3cd', color: '#856404' },
  '44043874': { bg: '#d4edda', color: '#155724' },
  '44043875': { bg: '#f8d7da', color: '#721c24' },
};

export default function StagePill({ stageId }: { stageId: string }) {
  const label = STAGE_LABELS[stageId] || stageId;
  const colors = STAGE_COLORS[stageId] || { bg: '#f0f0f0', color: '#676c79' };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        background: colors.bg,
        color: colors.color,
        fontFamily: "'DM Mono', monospace",
        fontSize: '10px',
        fontWeight: 500,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
}
