export const DAY_NAMES = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
  'domingo',
] as const;

export const DAY_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'] as const;

const MONTH_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

export function dayName(index: number): string {
  return DAY_NAMES[((index % 7) + 7) % 7] as string;
}

export function dayShort(index: number): string {
  return DAY_SHORT[((index % 7) + 7) % 7] as string;
}

/** "lunes" -> "Lunes", for the start of a sentence. */
export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = `${date.getUTCMonth() + 1}`.padStart(2, '0');
  const d = `${date.getUTCDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO date of the Monday on or before `date`. */
export function weekStartFor(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  // getUTCDay: 0 = Sunday, so Sunday belongs to the week that began 6 days ago.
  const offset = (utc.getUTCDay() + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - offset);
  return toIsoDate(utc);
}

/** Human label such as "lun 3 ago". */
export function formatWeekStart(weekStart: string): string {
  const parts = weekStart.split('-').map(Number);
  const [y, m, d] = parts;
  if (y === undefined || m === undefined || d === undefined) return weekStart;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return weekStart;
  return `${DAY_SHORT[(date.getUTCDay() + 6) % 7]} ${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]}`;
}
