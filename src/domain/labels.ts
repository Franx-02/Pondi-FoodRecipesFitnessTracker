import type { AllergenId, ApplianceId, Cuisine, DietId } from '@/domain/types';

/**
 * Display names for the domain's enums, kept in their own module so that
 * anything can read a label without pulling in the preference or planning
 * logic — `filters` needs these, and `preferences` depends on `planner`, which
 * depends on `filters`.
 */

export const DIET_OPTIONS: { id: DietId; label: string; blurb: string; emoji: string }[] = [
  { id: 'omnivore', label: 'De todo', blurb: 'Sin restricciones', emoji: '🍽️' },
  { id: 'pescatarian', label: 'Pescetariana', blurb: 'Pescado, pero no carne', emoji: '🐟' },
  { id: 'vegetarian', label: 'Vegetariana', blurb: 'Ni carne ni pescado', emoji: '🥕' },
  { id: 'vegan', label: 'Vegana', blurb: 'Cien por cien vegetal', emoji: '🌱' },
];

export const APPLIANCE_OPTIONS: { id: ApplianceId; label: string; emoji: string }[] = [
  { id: 'hob', label: 'Fuegos', emoji: '🔥' },
  { id: 'oven', label: 'Horno', emoji: '🔲' },
  { id: 'air-fryer', label: 'Freidora de aire', emoji: '🌀' },
  { id: 'slow-cooker', label: 'Olla lenta', emoji: '🍲' },
  { id: 'microwave', label: 'Microondas', emoji: '📻' },
];

export const ALLERGEN_OPTIONS: { id: AllergenId; label: string }[] = [
  { id: 'gluten', label: 'Gluten' },
  { id: 'dairy', label: 'Lácteos' },
  { id: 'nuts', label: 'Frutos secos' },
  { id: 'egg', label: 'Huevo' },
  { id: 'soy', label: 'Soja' },
  { id: 'shellfish', label: 'Marisco' },
];

export const CUISINE_LABELS: Record<Cuisine, string> = {
  british: 'Británica',
  italian: 'Italiana',
  indian: 'India',
  mexican: 'Mexicana',
  thai: 'Tailandesa',
  chinese: 'China',
  korean: 'Coreana',
  mediterranean: 'Mediterránea',
  'middle-eastern': 'Oriente Medio',
  japanese: 'Japonesa',
  american: 'Americana',
};

export const HOUSEHOLD_OPTIONS = [1, 2, 4, 6];

export function dietLabel(diet: DietId): string {
  return DIET_OPTIONS.find((option) => option.id === diet)?.label ?? diet;
}

export function applianceLabel(appliance: ApplianceId): string {
  return APPLIANCE_OPTIONS.find((option) => option.id === appliance)?.label ?? appliance;
}

export function allergenLabel(allergen: AllergenId): string {
  return ALLERGEN_OPTIONS.find((option) => option.id === allergen)?.label ?? allergen;
}

export function cuisineLabel(cuisine: Cuisine): string {
  return CUISINE_LABELS[cuisine] ?? cuisine;
}
