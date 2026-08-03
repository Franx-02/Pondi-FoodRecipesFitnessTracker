/**
 * Core domain vocabulary for Herbi.
 *
 * Everything here is plain data with no React or storage dependency so the
 * planner, budget and shopping-list rules can be unit tested in isolation.
 */

export type DietId = 'omnivore' | 'vegetarian' | 'vegan' | 'pescatarian';

export type AllergenId = 'gluten' | 'dairy' | 'nuts' | 'egg' | 'soy' | 'shellfish';

export type ApplianceId = 'hob' | 'oven' | 'air-fryer' | 'slow-cooker' | 'microwave';

export type AisleId =
  | 'fruit-veg'
  | 'meat-fish'
  | 'dairy-eggs'
  | 'bakery'
  | 'cupboard'
  | 'herbs-spices'
  | 'frozen'
  | 'world-foods';

/** Canonical measurement unit an ingredient is always priced and stored in. */
export type Unit = 'g' | 'ml' | 'unit' | 'clove' | 'tbsp' | 'tsp' | 'handful';

export type ProteinFamily =
  | 'chicken'
  | 'beef'
  | 'lamb'
  | 'pork'
  | 'fish'
  | 'legume'
  | 'tofu'
  | 'egg'
  | 'dairy'
  | 'grain';

export type Cuisine =
  | 'british'
  | 'italian'
  | 'indian'
  | 'mexican'
  | 'thai'
  | 'chinese'
  | 'korean'
  | 'mediterranean'
  | 'middle-eastern'
  | 'japanese'
  | 'american';

export interface Ingredient {
  id: string;
  name: string;
  aisle: AisleId;
  unit: Unit;
  /** Size of one shelf pack, expressed in `unit`. */
  packSize: number;
  /** Baseline price of one pack in GBP at a mid-market supermarket. */
  packPrice: number;
  /** Diets this ingredient is compatible with. */
  diets: DietId[];
  allergens: AllergenId[];
}

export interface RecipeIngredient {
  ingredientId: string;
  /** Quantity for the recipe's `baseServings`, in the ingredient's canonical unit. */
  quantity: number;
}

export interface NutritionPerServing {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
}

export interface Recipe {
  id: string;
  title: string;
  summary: string;
  cuisine: Cuisine;
  proteinFamily: ProteinFamily;
  /** Derived from the ingredients — the diets that can eat every component. */
  diets: DietId[];
  /** Derived union of the allergens present in the ingredients. */
  allergens: AllergenId[];
  /** Any one of these appliances is enough to cook the recipe. */
  appliances: ApplianceId[];
  baseServings: number;
  prepMinutes: number;
  cookMinutes: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  nutritionPerServing: NutritionPerServing;
  /** Stand-in for Herbi's generated photography — a deterministic tile. */
  emoji: string;
  accent: string;
}

export interface Supermarket {
  id: string;
  name: string;
  /** Multiplier applied to baseline pack prices. 1 = mid-market. */
  priceIndex: number;
  /** Aisle walk order in this retailer's stores. */
  aisleOrder: AisleId[];
}

export interface Preferences {
  diet: DietId;
  /** Ingredient ids the household will not eat. */
  dislikedIngredientIds: string[];
  avoidedAllergens: AllergenId[];
  appliances: ApplianceId[];
  householdSize: number;
  /** Weekly budget for dinners, in GBP. */
  weeklyBudget: number;
  supermarketId: string;
  /** How many dinners to plan, 1-7. */
  dinnersPerWeek: number;
  maxCookMinutes: number;
}

export interface PlannedMeal {
  /** 0 = Monday. */
  dayIndex: number;
  recipeId: string;
  servings: number;
}

export interface WeekPlan {
  /** ISO date (yyyy-mm-dd) of the Monday this plan starts on. */
  weekStart: string;
  meals: PlannedMeal[];
}

export interface ShoppingLine {
  ingredientId: string;
  name: string;
  aisle: AisleId;
  unit: Unit;
  /** Total quantity the plan calls for. */
  requiredQuantity: number;
  /** Whole packs you have to buy to cover `requiredQuantity`. */
  packs: number;
  packSize: number;
  /** Cost of `packs` packs at the chosen supermarket. */
  lineCost: number;
  /** Recipes that contributed to this line. */
  recipeIds: string[];
}

export interface ShoppingAisle {
  aisle: AisleId;
  label: string;
  lines: ShoppingLine[];
  subtotal: number;
}

export interface ShoppingList {
  aisles: ShoppingAisle[];
  total: number;
  itemCount: number;
}

export type BudgetVerdict = 'under' | 'on-track' | 'over';

export interface BudgetSummary {
  total: number;
  budget: number;
  remaining: number;
  /** 0-1+, where >1 means over budget. */
  ratio: number;
  verdict: BudgetVerdict;
  costPerServing: number;
  servings: number;
}

export interface Catalog {
  recipes: Recipe[];
  ingredients: Record<string, Ingredient>;
  supermarkets: Supermarket[];
}
