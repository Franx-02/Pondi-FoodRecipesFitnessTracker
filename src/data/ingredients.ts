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
 * Pack sizes and prices are modelled on Spanish supermarket shelves in euros;
 * the chosen retailer's `priceIndex` scales them at read time.
 */
const ROWS: Row[] = [
  // ------------------------------------------------------- frutas y verduras
  ['onion', 'Cebolla', 'fruit-veg', 'unit', 3, 1.1, PLANT],
  ['red-onion', 'Cebolla morada', 'fruit-veg', 'unit', 3, 1.25, PLANT],
  ['garlic', 'Ajo', 'fruit-veg', 'clove', 10, 0.7, PLANT],
  ['carrot', 'Zanahoria', 'fruit-veg', 'unit', 6, 0.95, PLANT],
  ['potato', 'Patatas', 'fruit-veg', 'g', 2000, 2.2, PLANT],
  ['sweet-potato', 'Boniato', 'fruit-veg', 'g', 1000, 2.1, PLANT],
  ['tomato', 'Tomate', 'fruit-veg', 'unit', 6, 1.6, PLANT],
  ['cherry-tomato', 'Tomates cherry', 'fruit-veg', 'g', 300, 1.4, PLANT],
  ['pepper', 'Pimiento', 'fruit-veg', 'unit', 3, 1.9, PLANT],
  ['courgette', 'Calabacín', 'fruit-veg', 'unit', 2, 1.3, PLANT],
  ['aubergine', 'Berenjena', 'fruit-veg', 'unit', 1, 1.1, PLANT],
  ['broccoli', 'Brócoli', 'fruit-veg', 'g', 350, 1.2, PLANT],
  ['cauliflower', 'Coliflor', 'fruit-veg', 'unit', 1, 1.6, PLANT],
  ['spinach', 'Espinacas', 'fruit-veg', 'g', 240, 1.5, PLANT],
  ['kale', 'Kale', 'fruit-veg', 'g', 200, 1.4, PLANT],
  ['mushroom', 'Champiñones', 'fruit-veg', 'g', 250, 1.5, PLANT],
  ['spring-onion', 'Cebolleta', 'fruit-veg', 'unit', 6, 0.9, PLANT],
  ['leek', 'Puerro', 'fruit-veg', 'unit', 3, 1.5, PLANT],
  ['celery', 'Apio', 'fruit-veg', 'unit', 5, 1.1, PLANT],
  ['gem-lettuce', 'Cogollos de lechuga', 'fruit-veg', 'unit', 2, 1.2, PLANT],
  ['cucumber', 'Pepino', 'fruit-veg', 'unit', 1, 0.9, PLANT],
  ['lemon', 'Limón', 'fruit-veg', 'unit', 4, 1.3, PLANT],
  ['lime', 'Lima', 'fruit-veg', 'unit', 4, 1.5, PLANT],
  ['ginger', 'Jengibre', 'fruit-veg', 'g', 100, 0.95, PLANT],
  ['chilli', 'Guindilla fresca', 'fruit-veg', 'unit', 4, 0.9, PLANT],
  ['avocado', 'Aguacate', 'fruit-veg', 'unit', 2, 2.2, PLANT],
  ['green-bean', 'Judías verdes', 'fruit-veg', 'g', 220, 1.6, PLANT],
  ['butternut', 'Calabaza', 'fruit-veg', 'g', 500, 1.7, PLANT],
  ['coriander', 'Cilantro fresco', 'fruit-veg', 'handful', 4, 0.95, PLANT],
  ['parsley', 'Perejil fresco', 'fruit-veg', 'handful', 4, 0.9, PLANT],
  ['basil', 'Albahaca fresca', 'fruit-veg', 'handful', 4, 1.1, PLANT],
  ['mint', 'Hierbabuena', 'fruit-veg', 'handful', 4, 0.95, PLANT],
  ['rosemary', 'Romero fresco', 'fruit-veg', 'handful', 6, 0.9, PLANT],
  ['thyme', 'Tomillo fresco', 'fruit-veg', 'handful', 6, 0.9, PLANT],

  // ------------------------------------------------ carnicería y pescadería
  ['chicken-breast', 'Pechuga de pollo', 'meat-fish', 'g', 600, 5.2, MEAT],
  ['chicken-thigh', 'Contramuslos de pollo', 'meat-fish', 'g', 650, 3.9, MEAT],
  ['beef-mince', 'Carne picada de ternera', 'meat-fish', 'g', 500, 5.5, MEAT],
  ['diced-beef', 'Ternera para guisar', 'meat-fish', 'g', 400, 5.8, MEAT],
  ['lamb-mince', 'Carne picada de cordero', 'meat-fish', 'g', 500, 6.9, MEAT],
  ['sausage', 'Salchichas frescas', 'meat-fish', 'unit', 6, 3.4, MEAT],
  ['bacon', 'Bacon ahumado', 'meat-fish', 'g', 300, 2.9, MEAT],
  ['salmon', 'Lomo de salmón', 'meat-fish', 'unit', 2, 5.6, FISH],
  ['cod', 'Lomo de bacalao', 'meat-fish', 'unit', 2, 5.2, FISH],
  ['prawn', 'Langostinos', 'meat-fish', 'g', 180, 3.9, FISH, ['shellfish']],

  // ---------------------------------------------------------- lácteos y huevos
  ['egg', 'Huevos camperos', 'dairy-eggs', 'unit', 6, 1.95, VEGGIE, ['egg']],
  ['milk', 'Leche semidesnatada', 'dairy-eggs', 'ml', 2000, 1.6, VEGGIE, ['dairy']],
  ['butter', 'Mantequilla', 'dairy-eggs', 'g', 250, 2.4, VEGGIE, ['dairy']],
  ['cheddar', 'Queso cheddar', 'dairy-eggs', 'g', 400, 3.9, VEGGIE, ['dairy']],
  ['parmesan', 'Queso parmesano', 'dairy-eggs', 'g', 150, 3.2, VEGGIE, ['dairy']],
  ['feta', 'Queso feta', 'dairy-eggs', 'g', 200, 2.3, VEGGIE, ['dairy']],
  ['greek-yogurt', 'Yogur griego', 'dairy-eggs', 'g', 500, 1.8, VEGGIE, ['dairy']],
  ['double-cream', 'Nata para cocinar', 'dairy-eggs', 'ml', 300, 1.6, VEGGIE, ['dairy']],
  ['mozzarella', 'Mozzarella', 'dairy-eggs', 'g', 125, 1.1, VEGGIE, ['dairy']],
  ['halloumi', 'Queso halloumi', 'dairy-eggs', 'g', 225, 2.9, VEGGIE, ['dairy']],
  ['creme-fraiche', 'Crema fresca', 'dairy-eggs', 'ml', 300, 1.5, VEGGIE, ['dairy']],

  // ------------------------------------------------------------------ panadería
  ['tortilla', 'Tortillas de trigo', 'bakery', 'unit', 8, 1.6, PLANT, ['gluten']],
  ['naan', 'Pan naan', 'bakery', 'unit', 2, 1.5, VEGGIE, ['gluten', 'dairy']],
  ['burger-bun', 'Panecillos de hamburguesa', 'bakery', 'unit', 4, 1.4, VEGGIE, ['gluten', 'egg']],
  ['pitta', 'Pan de pita', 'bakery', 'unit', 6, 1.2, PLANT, ['gluten']],

  // -------------------------------------------------------------------- despensa
  ['penne', 'Macarrones', 'cupboard', 'g', 500, 1.1, PLANT, ['gluten']],
  ['spaghetti', 'Espaguetis', 'cupboard', 'g', 500, 1.05, PLANT, ['gluten']],
  ['basmati', 'Arroz basmati', 'cupboard', 'g', 1000, 2.4, PLANT],
  ['arborio', 'Arroz arborio', 'cupboard', 'g', 500, 1.9, PLANT],
  ['egg-noodle', 'Fideos al huevo', 'cupboard', 'g', 250, 1.6, VEGGIE, ['gluten', 'egg']],
  ['rice-noodle', 'Fideos de arroz', 'cupboard', 'g', 250, 1.8, PLANT],
  ['couscous', 'Cuscús', 'cupboard', 'g', 500, 1.6, PLANT, ['gluten']],
  ['red-lentil', 'Lentejas rojas', 'cupboard', 'g', 500, 1.5, PLANT],
  ['chickpea', 'Garbanzos cocidos', 'cupboard', 'g', 400, 0.75, PLANT],
  ['black-bean', 'Alubias negras', 'cupboard', 'g', 400, 0.9, PLANT],
  ['kidney-bean', 'Alubias rojas', 'cupboard', 'g', 400, 0.85, PLANT],
  ['butter-bean', 'Judiones', 'cupboard', 'g', 400, 0.95, PLANT],
  ['chopped-tomato', 'Tomate troceado', 'cupboard', 'g', 400, 0.7, PLANT],
  ['passata', 'Tomate triturado', 'cupboard', 'g', 500, 1.1, PLANT],
  ['coconut-milk', 'Leche de coco', 'cupboard', 'ml', 400, 1.4, PLANT],
  ['tomato-puree', 'Concentrado de tomate', 'cupboard', 'g', 200, 0.95, PLANT],
  ['stock-cube', 'Pastillas de caldo', 'cupboard', 'unit', 10, 1.3, PLANT],
  ['olive-oil', 'Aceite de oliva virgen extra', 'cupboard', 'ml', 500, 4.5, PLANT],
  ['veg-oil', 'Aceite de girasol', 'cupboard', 'ml', 1000, 2.1, PLANT],
  ['soy-sauce', 'Salsa de soja', 'cupboard', 'ml', 150, 1.5, PLANT, ['soy', 'gluten']],
  ['balsamic', 'Vinagre balsámico', 'cupboard', 'ml', 250, 1.8, PLANT],
  ['honey', 'Miel', 'cupboard', 'g', 340, 3.2, VEGGIE],
  ['peanut-butter', 'Crema de cacahuete', 'cupboard', 'g', 340, 2.4, PLANT, ['nuts']],
  ['tahini', 'Tahini', 'cupboard', 'g', 270, 3.2, PLANT],
  ['flour', 'Harina de trigo', 'cupboard', 'g', 1500, 1.1, PLANT, ['gluten']],
  ['panko', 'Pan rallado panko', 'cupboard', 'g', 200, 1.5, PLANT, ['gluten']],
  ['tuna', 'Atún en conserva', 'cupboard', 'g', 145, 1.4, FISH],
  ['sweetcorn', 'Maíz dulce', 'cupboard', 'g', 325, 0.9, PLANT],
  ['olive', 'Aceitunas negras', 'cupboard', 'g', 200, 1.5, PLANT],
  ['sundried-tomato', 'Tomates secos', 'cupboard', 'g', 280, 2.1, PLANT],
  ['caster-sugar', 'Azúcar', 'cupboard', 'g', 1000, 1.3, PLANT],
  ['rice-vinegar', 'Vinagre de arroz', 'cupboard', 'ml', 150, 1.5, PLANT],
  ['cornflour', 'Maicena', 'cupboard', 'g', 250, 1.1, PLANT],

  // -------------------------------------------------------------------- especias
  ['cumin', 'Comino molido', 'herbs-spices', 'tsp', 25, 1.2, PLANT],
  ['paprika', 'Pimentón', 'herbs-spices', 'tsp', 25, 1.2, PLANT],
  ['smoked-paprika', 'Pimentón ahumado', 'herbs-spices', 'tsp', 25, 1.4, PLANT],
  ['turmeric', 'Cúrcuma', 'herbs-spices', 'tsp', 25, 1.3, PLANT],
  ['garam-masala', 'Garam masala', 'herbs-spices', 'tsp', 25, 1.6, PLANT],
  ['curry-powder', 'Curry en polvo', 'herbs-spices', 'tsp', 25, 1.3, PLANT],
  ['chilli-flakes', 'Copos de guindilla', 'herbs-spices', 'tsp', 20, 1.2, PLANT],
  ['oregano', 'Orégano seco', 'herbs-spices', 'tsp', 20, 1.1, PLANT],
  ['mixed-herbs', 'Hierbas provenzales', 'herbs-spices', 'tsp', 20, 1.1, PLANT],
  ['cinnamon', 'Canela molida', 'herbs-spices', 'tsp', 20, 1.3, PLANT],
  ['ground-coriander', 'Cilantro molido', 'herbs-spices', 'tsp', 25, 1.3, PLANT],
  ['black-pepper', 'Pimienta negra', 'herbs-spices', 'tsp', 40, 1.5, PLANT],
  ['salt', 'Sal', 'herbs-spices', 'tsp', 200, 0.7, PLANT],

  // ------------------------------------------------------------------ congelados
  ['frozen-pea', 'Guisantes congelados', 'frozen', 'g', 900, 1.7, PLANT],
  ['frozen-chip', 'Patatas fritas congeladas', 'frozen', 'g', 1500, 2.2, PLANT],
  ['frozen-spinach', 'Espinacas congeladas', 'frozen', 'g', 800, 1.6, PLANT],

  // --------------------------------------------------------------- internacional
  ['red-curry-paste', 'Pasta de curry rojo', 'world-foods', 'g', 180, 2.2, PLANT],
  ['green-curry-paste', 'Pasta de curry verde', 'world-foods', 'g', 180, 2.2, PLANT],
  ['gochujang', 'Gochujang', 'world-foods', 'g', 250, 3.5, PLANT, ['soy']],
  ['miso', 'Pasta de miso', 'world-foods', 'g', 300, 3.6, PLANT, ['soy']],
  ['harissa', 'Harissa', 'world-foods', 'g', 90, 1.8, PLANT],
  ['sriracha', 'Sriracha', 'world-foods', 'ml', 200, 2.2, PLANT],
  ['fish-sauce', 'Salsa de pescado', 'world-foods', 'ml', 150, 2.1, FISH],
  ['sesame-oil', 'Aceite de sésamo', 'world-foods', 'ml', 150, 2.6, PLANT],
  ['sesame-seed', 'Semillas de sésamo', 'world-foods', 'g', 100, 1.3, PLANT],
  ['tofu', 'Tofu firme', 'world-foods', 'g', 280, 2.1, PLANT, ['soy']],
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
