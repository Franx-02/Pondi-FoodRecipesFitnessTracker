import type { Unit } from '@/domain/types';

function trimNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`.replace(/0+$/, '').replace(/\.$/, '');
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** Renders a quantity the way a shopping list would: "1.2kg", "3 cloves". */
export function formatQuantity(quantity: number, unit: Unit): string {
  const q = Math.round(quantity * 100) / 100;
  switch (unit) {
    case 'g':
      return q >= 1000 ? `${trimNumber(q / 1000)}kg` : `${trimNumber(q)}g`;
    case 'ml':
      return q >= 1000 ? `${trimNumber(q / 1000)}l` : `${trimNumber(q)}ml`;
    case 'clove':
      return `${trimNumber(q)} ${plural(q, 'clove', 'cloves')}`;
    case 'tbsp':
      return `${trimNumber(q)} tbsp`;
    case 'tsp':
      return `${trimNumber(q)} tsp`;
    case 'handful':
      return `${trimNumber(q)} ${plural(q, 'handful', 'handfuls')}`;
    case 'unit':
    default:
      return `${trimNumber(q)}`;
  }
}

/** "2 x 400g tin" style pack description for the shopping list. */
export function formatPacks(packs: number, packSize: number, unit: Unit): string {
  const size = formatQuantity(packSize, unit);
  return packs === 1 ? size : `${packs} × ${size}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}
