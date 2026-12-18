export type CaseStatus = 'open' | 'executed' | 'rejected';

export const STATUS_LABEL: Record<CaseStatus, string> = {
  open: 'Awaiting review',
  executed: 'Executed (simulated)',
  rejected: 'Rejected',
};
