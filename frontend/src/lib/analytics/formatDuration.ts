const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return 'Not yet tracked';
  const rounded = Math.max(0, Math.round(seconds));
  if (rounded < MINUTE) return `${rounded}s`;
  if (rounded < HOUR) return `${Math.round(rounded / MINUTE)}m`;
  if (rounded < DAY) {
    const hours = Math.floor(rounded / HOUR);
    const minutes = Math.floor((rounded % HOUR) / MINUTE);
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const days = Math.floor(rounded / DAY);
  const hours = Math.floor((rounded % DAY) / HOUR);
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}
