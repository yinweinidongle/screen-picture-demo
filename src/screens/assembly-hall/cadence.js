export const CYCLE_SECONDS = 24;
export const PITCH = 9;
export const TRANSFER_START = 0.72;
export function transferFraction(phase) {
  const u = Math.min(1, Math.max(0, (phase - TRANSFER_START) / (1 - TRANSFER_START)));
  return u * u * (3 - 2 * u);
}
