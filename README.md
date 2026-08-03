# Herbi — meal planner + recipes

A mobile app (iOS + Android) that plans a week of dinners around how you eat,
what you cook with and what you can spend, then turns the week into a shopping
list sorted by your supermarket's aisles.

The app is in Spanish and prices everything in euros against Spanish
supermarkets. Built with Expo (React Native) and TypeScript; all logic runs
on-device — there is no backend and no network call.

## What it does

**Onboarding** asks seven questions: household size and how many dinners you
want, your diet, allergens to avoid, foods you don't eat, the appliances you
own, where you shop, and your weekly budget.

**Plan** shows the week. Every dinner can be swapped for a fresh suggestion that
still fits your preferences and budget, removed, or opened in full. A budget bar
keeps the running shop total in front of you.

**Discover** is a swipeable deck of dinners that fit your week — swipe right (or
tap +) to add to the first free day, left to skip. Suggestions are ordered by
what you already cook.

**Shopping** aggregates the week into whole packs, grouped and ordered by aisle
for your chosen retailer, with per-line and total costs, tickable as you shop.

**Profile** lets you change any answer afterwards. Tightening a preference
reconciles the existing plan rather than throwing it away.

## Running it

```bash
npm install
npm start          # then press i / a, or scan the QR with Expo Go
npm run ios        # iOS simulator (macOS only)
npm run android    # Android emulator
npm run web        # quick look in a browser, no device needed
```

The fastest way onto a real phone is `npm start` and scanning the QR code with
[Expo Go](https://expo.dev/go) — no build, no Xcode, no Android Studio.

## Tests

```bash
npm run verify           # typecheck + lint + every test
npm run test:unit        # domain and store logic, no React tree
npm run test:integration # screens driven through expo-router
npm run test:coverage
```

288 tests across 20 suites; ~97% statement coverage.

The unit suites cover the catalog's integrity (every recipe's diet and allergen
profile is *derived* from its ingredients, so the two cannot drift), pricing,
pack rounding, aisle ordering, budget verdicts, the planner's determinism,
variety and budget-fitting, and the store's reducers. The integration suites
render the real routes and drive them the way a user would: the full onboarding
questionnaire, swapping and removing dinners, ticking the shopping list off,
the Discover deck, scaling a recipe's servings, changing preferences after the
fact, and surviving a restart with corrupt stored data.

## How it is put together

```
app/                 expo-router routes (onboarding, tabs, recipe detail)
src/domain/          pure logic: planner, pricing, shopping, budget, filters
src/domain/labels.ts display names for the domain enums, in Spanish
src/data/            recipe, ingredient and supermarket catalogs
src/store/           zustand store, persisted to AsyncStorage
src/components/      shared UI
src/theme/           colours, spacing, type scale
__tests__/unit/      domain + store
__tests__/integration/ screens and flows
```

The domain layer has no React or storage dependency, which is what lets the
planning rules be tested directly.

### Two costs, deliberately

`estimateRecipeCost` is the proportional value of what a recipe uses — two
cloves' share of a head of garlic. It is what recipe cards and the detail screen
show.

The shopping list total is what you actually pay: quantities are pooled across
every meal *first*, then rounded up to whole packs, so two recipes that each
need half a tin buy one tin between them. That total is what the budget bar and
the planner's budget fitting work against.

### Plan generation

Recipes are filtered to those the household can eat (diet, allergens, dislikes,
appliances, time), shuffled with a seeded PRNG so a given seed always yields the
same week, then picked to minimise repeated proteins and cuisines. If the week
comes out over budget, the costliest dinner is swapped for the cheapest eligible
replacement until it fits or no swap helps.

When the pool is too small to fill the week, days are left empty and a shortfall
is reported — the planner never repeats a dinner to pad the week out, and never
suggests something the household said it cannot eat.

## Data

The catalog holds 38 dinner recipes and ~120 ingredients with pack sizes and
Spanish shelf prices in euros, plus seven retailers — Mercadona, Carrefour,
Lidl, Aldi, Dia, Alcampo and El Corte Inglés — that each scale those prices and
order the list for their own aisle layout. Recipe imagery is a deterministic colour-and-
glyph tile derived from the recipe, so the app ships no image assets and works
entirely offline.
