const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/** Thousands separators and at most one decimal: `2,510.8`. */
export function formatNumber(value: number): string {
  return number.format(value);
}

/** `36.1%` */
export function formatPercent(value: number): string {
  return `${formatNumber(value)}%`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `11 Feb`, in UTC. Built from parts because the browser's `en-GB` format gives "Sept". */
export function formatDayAndMonth(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** `11 Feb 2026`, in UTC. */
export function formatDate(date: Date): string {
  return `${formatDayAndMonth(date)} ${date.getUTCFullYear()}`;
}

/** `09:30`, in UTC. */
export function formatTime(date: Date): string {
  return date.toISOString().slice(11, 16);
}
