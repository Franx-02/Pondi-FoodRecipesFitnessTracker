import type { AllergenId, DietId, Ingredient } from '@/domain/types';

/**
 * Diet compatibility shorthands. An ingredient lists every diet that is allowed
 * to eat it, so filtering is a simple `includes` check.
 */
const PLANT: DietId[] = ['omnivore', 'vegetarian', 'vegan', 'pescatarian'];
const VEGGIE: DietId[] = ['omnivore', 'vegetarian', 'pescatarian'];
const FISH: DietId[] = ['omnivore', 'pescatarian'];
const MEAT: DietId[] = ['omnivore'];

type Row = [
  id: string,
  name: string,
  aisle: Ingredient['aisle'],
  unit: Ingredient['unit'],
  packSize: number,
  packPrice: number,
  diets: DietId[],
  allergens?: AllergenId[],
];

/**
 * Pack sizes and prices are modelled on mid-market UK supermarket shelves; the
 * chosen retailer's `priceIndex` scales them at read time.
 */
const ROWS: Row[] = [
  // ---------------------------------------------------------------- fruit & veg
  ['onion', 'Onion', 'fruit-veg', 'unit', 3, 0.95, PLANT],
  ['red-onion', 'Red onion', 'fruit-veg', 'unit', 3, 1.05, PLANT],
  ['garlic', 'Garlic', 'fruit-veg', 'clove', 10, 0.6, PLANT],
  ['carrot', 'Carrot', 'fruit-veg', 'unit', 6, 0.85, PLANT],
  ['potato', 'Potatoes', 'fruit-veg', 'g', 2000, 1.8, PLANT],
  ['sweet-potato', 'Sweet potato', 'fruit-veg', 'g', 1000, 1.6, PLANT],
  ['tomato', 'Tomato', 'fruit-veg', 'unit', 6, 1.4, PLANT],
  ['cherry-tomato', 'Cherry tomatoes', 'fruit-veg', 'g', 300, 1.2, PLANT],
  ['pepper', 'Bell pepper', 'fruit-veg', 'unit', 3, 1.6, PLANT],
  ['courgette', 'Courgette', 'fruit-veg', 'unit', 2, 1.1, PLANT],
  ['aubergine', 'Aubergine', 'fruit-veg', 'unit', 1, 0.95, PLANT],
  ['broccoli', 'Broccoli', 'fruit-veg', 'g', 350, 0.75, PLANT],
  ['cauliflower', 'Cauliflower', 'fruit-veg', 'unit', 1, 1.2, PLANT],
  ['spinach', 'Spinach', 'fruit-veg', 'g', 240, 1.35, PLANT],
  ['kale', 'Kale', 'fruit-veg', 'g', 200, 1.1, PLANT],
  ['mushroom', 'Mushrooms', 'fruit-veg', 'g', 250, 1.05, PLANT],
  ['spring-onion', 'Spring onions', 'fruit-veg', 'unit', 6, 0.65, PLANT],
  ['leek', 'Leek', 'fruit-veg', 'unit', 3, 1.3, PLANT],
  ['celery', 'Celery', 'fruit-veg', 'unit', 5, 0.85, PLANT],
  ['gem-lettuce', 'Little gem lettuce', 'fruit-veg', 'unit', 2, 1.0, PLANT],
  ['cucumber', 'Cucumber', 'fruit-veg', 'unit', 1, 0.79, PLANT],
  ['lemon', 'Lemon', 'fruit-veg', 'unit', 4, 1.1, PLANT],
  ['lime', 'Lime', 'fruit-veg', 'unit', 4, 1.1, PLANT],
  ['ginger', 'Ginger', 'fruit-veg', 'g', 100, 0.8, PLANT],
  ['chilli', 'Red chilli', 'fruit-veg', 'unit', 4, 0.75, PLANT],
  ['avocado', 'Avocado', 'fruit-veg', 'unit', 2, 1.9, PLANT],
  ['green-bean', 'Green beans', 'fruit-veg', 'g', 220, 1.25, PLANT],
  ['butternut', 'Butternut squash', 'fruit-veg', 'g', 500, 1.5, PLANT],
  ['coriander', 'Fresh coriander', 'fruit-veg', 'handful', 4, 0.85, PLANT],
  ['parsley', 'Fresh parsley', 'fruit-veg', 'handful', 4, 0.85, PLANT],
  ['basil', 'Fresh basil', 'fruit-veg', 'handful', 4, 0.9, PLANT],
  ['mint', 'Fresh mint', 'fruit-veg', 'handful', 4, 0.85, PLANT],
  ['rosemary', 'Fresh rosemary', 'fruit-veg', 'handful', 6, 0.8, PLANT],
  ['thyme', 'Fresh thyme', 'fruit-veg', 'handful', 6, 0.8, PLANT],

  // ----------------------------------------------------------------- meat & fish
  ['chicken-breast', 'Chicken breast', 'meat-fish', 'g', 600, 5.5, MEAT],
  ['chicken-thigh', 'Chicken thighs', 'meat-fish', 'g', 650, 4.2, MEAT],
  ['beef-mince', 'Beef mince (5%)', 'meat-fish', 'g', 500, 4.5, MEAT],
  ['diced-beef', 'Diced beef', 'meat-fish', 'g', 400, 5.2, MEAT],
  ['lamb-mince', 'Lamb mince', 'meat-fish', 'g', 500, 5.9, MEAT],
  ['sausage', 'Pork sausages', 'meat-fish', 'unit', 6, 3.2, MEAT],
  ['bacon', 'Smoked bacon', 'meat-fish', 'g', 300, 2.8, MEAT],
  ['salmon', 'Salmon fillet', 'meat-fish', 'unit', 2, 4.5, FISH],
  ['cod', 'Cod fillet', 'meat-fish', 'unit', 2, 4.2, FISH],
  ['prawn', 'King prawns', 'meat-fish', 'g', 180, 3.5, FISH, ['shellfish']],

  // ---------------------------------------------------------------- dairy & eggs
  ['egg', 'Free range eggs', 'dairy-eggs', 'unit', 6, 1.8, VEGGIE, ['egg']],
  ['milk', 'Semi-skimmed milk', 'dairy-eggs', 'ml', 2000, 1.45, VEGGIE, ['dairy']],
  ['butter', 'Butter', 'dairy-eggs', 'g', 250, 2.2, VEGGIE, ['dairy']],
  ['cheddar', 'Mature cheddar', 'dairy-eggs', 'g', 400, 3.2, VEGGIE, ['dairy']],
  ['parmesan', 'Parmesan', 'dairy-eggs', 'g', 150, 2.9, VEGGIE, ['dairy']],
  ['feta', 'Feta', 'dairy-eggs', 'g', 200, 2.1, VEGGIE, ['dairy']],
  ['greek-yogurt', 'Greek yogurt', 'dairy-eggs', 'g', 500, 1.65, VEGGIE, ['dairy']],
  ['double-cream', 'Double cream', 'dairy-eggs', 'ml', 300, 1.35, VEGGIE, ['dairy']],
  ['mozzarella', 'Mozzarella', 'dairy-eggs', 'g', 125, 0.95, VEGGIE, ['dairy']],
  ['halloumi', 'Halloumi', 'dairy-eggs', 'g', 225, 2.5, VEGGIE, ['dairy']],
  ['creme-fraiche', 'Crème fraîche', 'dairy-eggs', 'ml', 300, 1.3, VEGGIE, ['dairy']],

  // --------------------------------------------------------------------- bakery
  ['tortilla', 'Tortilla wraps', 'bakery', 'unit', 8, 1.1, PLANT, ['gluten']],
  ['naan', 'Naan breads', 'bakery', 'unit', 2, 0.95, VEGGIE, ['gluten', 'dairy']],
  ['burger-bun', 'Brioche buns', 'bakery', 'unit', 4, 1.2, VEGGIE, ['gluten', 'egg']],
  ['pitta', 'Pitta breads', 'bakery', 'unit', 6, 0.85, PLANT, ['gluten']],

  // ------------------------------------------------------------------- cupboard
  ['penne', 'Penne pasta', 'cupboard', 'g', 500, 0.85, PLANT, ['gluten']],
  ['spaghetti', 'Spaghetti', 'cupboard', 'g', 500, 0.85, PLANT, ['gluten']],
  ['basmati', 'Basmati rice', 'cupboard', 'g', 1000, 1.9, PLANT],
  ['arborio', 'Arborio rice', 'cupboard', 'g', 500, 1.7, PLANT],
  ['egg-noodle', 'Egg noodles', 'cupboard', 'g', 250, 1.1, VEGGIE, ['gluten', 'egg']],
  ['rice-noodle', 'Rice noodles', 'cupboard', 'g', 250, 1.35, PLANT],
  ['couscous', 'Couscous', 'cupboard', 'g', 500, 1.2, PLANT, ['gluten']],
  ['red-lentil', 'Red lentils', 'cupboard', 'g', 500, 1.3, PLANT],
  ['chickpea', 'Chickpeas (tin)', 'cupboard', 'g', 400, 0.55, PLANT],
  ['black-bean', 'Black beans (tin)', 'cupboard', 'g', 400, 0.65, PLANT],
  ['kidney-bean', 'Kidney beans (tin)', 'cupboard', 'g', 400, 0.55, PLANT],
  ['butter-bean', 'Butter beans (tin)', 'cupboard', 'g', 400, 0.75, PLANT],
  ['chopped-tomato', 'Chopped tomatoes (tin)', 'cupboard', 'g', 400, 0.55, PLANT],
  ['passata', 'Passata', 'cupboard', 'g', 500, 0.95, PLANT],
  ['coconut-milk', 'Coconut milk', 'cupboard', 'ml', 400, 1.1, PLANT],
  ['tomato-puree', 'Tomato purée', 'cupboard', 'g', 200, 0.75, PLANT],
  ['stock-cube', 'Stock cubes', 'cupboard', 'unit', 10, 1.1, PLANT],
  ['olive-oil', 'Olive oil', 'cupboard', 'ml', 500, 3.5, PLANT],
  ['veg-oil', 'Vegetable oil', 'cupboard', 'ml', 1000, 1.85, PLANT],
  ['soy-sauce', 'Soy sauce', 'cupboard', 'ml', 150, 1.3, PLANT, ['soy', 'gluten']],
  ['balsamic', 'Balsamic vinegar', 'cupboard', 'ml', 250, 1.65, PLANT],
  ['honey', 'Honey', 'cupboard', 'g', 340, 2.2, VEGGIE],
  ['peanut-butter', 'Peanut butter', 'cupboard', 'g', 340, 1.9, PLANT, ['nuts']],
  ['tahini', 'Tahini', 'cupboard', 'g', 270, 2.6, PLANT],
  ['flour', 'Plain flour', 'cupboard', 'g', 1500, 0.9, PLANT, ['gluten']],
  ['panko', 'Panko breadcrumbs', 'cupboard', 'g', 200, 1.0, PLANT, ['gluten']],
  ['tuna', 'Tuna (tin)', 'cupboard', 'g', 145, 1.15, FISH],
  ['sweetcorn', 'Sweetcorn (tin)', 'cupboard', 'g', 325, 0.65, PLANT],
  ['olive', 'Black olives', 'cupboard', 'g', 200, 1.4, PLANT],
  ['sundried-tomato', 'Sun-dried tomatoes', 'cupboard', 'g', 280, 1.6, PLANT],
  ['caster-sugar', 'Caster sugar', 'cupboard', 'g', 1000, 1.05, PLANT],
  ['rice-vinegar', 'Rice vinegar', 'cupboard', 'ml', 150, 1.2, PLANT],
  ['cornflour', 'Cornflour', 'cupboard', 'g', 250, 0.85, PLANT],

  // --------------------------------------------------------------- herbs & spices
  ['cumin', 'Ground cumin', 'herbs-spices', 'tsp', 25, 1.1, PLANT],
  ['paprika', 'Paprika', 'herbs-spices', 'tsp', 25, 1.1, PLANT],
  ['smoked-paprika', 'Smoked paprika', 'herbs-spices', 'tsp', 25, 1.3, PLANT],
  ['turmeric', 'Turmeric', 'herbs-spices', 'tsp', 25, 1.1, PLANT],
  ['garam-masala', 'Garam masala', 'herbs-spices', 'tsp', 25, 1.3, PLANT],
  ['curry-powder', 'Curry powder', 'herbs-spices', 'tsp', 25, 1.1, PLANT],
  ['chilli-flakes', 'Chilli flakes', 'herbs-spices', 'tsp', 20, 1.0, PLANT],
  ['oregano', 'Dried oregano', 'herbs-spices', 'tsp', 20, 0.95, PLANT],
  ['mixed-herbs', 'Mixed herbs', 'herbs-spices', 'tsp', 20, 0.95, PLANT],
  ['cinnamon', 'Ground cinnamon', 'herbs-spices', 'tsp', 20, 1.1, PLANT],
  ['ground-coriander', 'Ground coriander', 'herbs-spices', 'tsp', 25, 1.1, PLANT],
  ['black-pepper', 'Black pepper', 'herbs-spices', 'tsp', 40, 1.2, PLANT],
  ['salt', 'Sea salt', 'herbs-spices', 'tsp', 200, 0.65, PLANT],

  // --------------------------------------------------------------------- frozen
  ['frozen-pea', 'Frozen peas', 'frozen', 'g', 900, 1.5, PLANT],
  ['frozen-chip', 'Oven chips', 'frozen', 'g', 1500, 1.75, PLANT],
  ['frozen-spinach', 'Frozen spinach', 'frozen', 'g', 800, 1.4, PLANT],

  // ---------------------------------------------------------------- world foods
  ['red-curry-paste', 'Thai red curry paste', 'world-foods', 'g', 180, 1.6, PLANT],
  ['green-curry-paste', 'Thai green curry paste', 'world-foods', 'g', 180, 1.6, PLANT],
  ['gochujang', 'Gochujang', 'world-foods', 'g', 250, 2.6, PLANT, ['soy']],
  ['miso', 'Miso paste', 'world-foods', 'g', 300, 2.8, PLANT, ['soy']],
  ['harissa', 'Harissa paste', 'world-foods', 'g', 90, 1.3, PLANT],
  ['sriracha', 'Sriracha', 'world-foods', 'ml', 200, 1.75, PLANT],
  ['fish-sauce', 'Fish sauce', 'world-foods', 'ml', 150, 1.6, FISH],
  ['sesame-oil', 'Sesame oil', 'world-foods', 'ml', 150, 1.9, PLANT],
  ['sesame-seed', 'Sesame seeds', 'world-foods', 'g', 100, 1.0, PLANT],
  ['tofu', 'Firm tofu', 'world-foods', 'g', 280, 1.85, PLANT, ['soy']],
];

export const INGREDIENTS: Record<string, Ingredient> = Object.fromEntries(
  ROWS.map(([id, name, aisle, unit, packSize, packPrice, diets, allergens]) => [
    id,
    { id, name, aisle, unit, packSize, packPrice, diets, allergens: allergens ?? [] },
  ])
);

export const INGREDIENT_LIST: Ingredient[] = Object.values(INGREDIENTS);

/** Ingredients worth offering on the "foods you don't eat" onboarding step. */
export const COMMON_DISLIKES: string[] = [
  'mushroom',
  'aubergine',
  'olive',
  'coriander',
  'chilli',
  'prawn',
  'tofu',
  'feta',
  'avocado',
  'kale',
  'spinach',
  'butternut',
  'salmon',
  'lamb-mince',
  'sundried-tomato',
  'peanut-butter',
];
