import type { Unit } from '@/domain/types';

/** Spanish decimals use a comma, and trailing zeroes are dropped. */
export function formatNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return `${rounded}`;
  return `${rounded}`.replace('.', ',');
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** Renders a quantity the way a shopping list would: "1,2 kg", "3 dientes". */
export function formatQuantity(quantity: number, unit: Unit): string {
  const q = Math.round(quantity * 100) / 100;
  switch (unit) {
    case 'g':
      return q >= 1000 ? `${formatNumber(q / 1000)} kg` : `${formatNumber(q)} g`;
    case 'ml':
      return q >= 1000 ? `${formatNumber(q / 1000)} l` : `${formatNumber(q)} ml`;
    case 'clove':
      return `${formatNumber(q)} ${plural(q, 'diente', 'dientes')}`;
    case 'tbsp':
      return `${formatNumber(q)} cda`;
    case 'tsp':
      return `${formatNumber(q)} cdta`;
    case 'handful':
      return `${formatNumber(q)} ${plural(q, 'puñado', 'puñados')}`;
    case 'unit':
    default:
      return `${formatNumber(q)} ${plural(q, 'ud', 'uds')}`;
  }
}

/** "2 × 400 g" style pack description for the shopping list. */
export function formatPacks(packs: number, packSize: number, unit: Unit): string {
  const size = formatQuantity(packSize, unit);
  return packs === 1 ? size : `${packs} × ${size}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} min`;
}
