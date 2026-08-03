import { INGREDIENTS } from '@/data/ingredients';
import { RECIPES } from '@/data/recipes';
import { SUPERMARKETS } from '@/data/supermarkets';
import type { Catalog } from '@/domain/types';

export const CATALOG: Catalog = {
  recipes: RECIPES,
  ingredients: INGREDIENTS,
  supermarkets: SUPERMARKETS,
};
