export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export function calculatePayableFee(consultationFee, visitType) {
  const baseFee = Number(consultationFee);
  if (!Number.isFinite(baseFee) || baseFee <= 0) return 0;
  return visitType === 'video' ? Math.round(baseFee * 0.8) : baseFee;
}
