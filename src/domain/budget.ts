import { formatMoney, roundMoney } from '@/domain/pricing';
import { shoppingListTotal } from '@/domain/shopping';
import type { BudgetSummary, BudgetVerdict, Catalog, Supermarket, WeekPlan } from '@/domain/types';

/** Anything above this share of the budget is "on track" rather than "under". */
const ON_TRACK_THRESHOLD = 0.85;

export function verdictFor(total: number, budget: number): BudgetVerdict {
  if (budget <= 0) return 'over';
  if (total > budget) return 'over';
  if (total >= budget * ON_TRACK_THRESHOLD) return 'on-track';
  return 'under';
}

export function summarizeBudget(
  plan: WeekPlan,
  catalog: Catalog,
  supermarket: Supermarket,
  weeklyBudget: number
): BudgetSummary {
  const total = shoppingListTotal(plan, catalog, supermarket);
  const servings = plan.meals.reduce((sum, meal) => sum + meal.servings, 0);
  return {
    total,
    budget: roundMoney(weeklyBudget),
    remaining: roundMoney(weeklyBudget - total),
    ratio: weeklyBudget > 0 ? total / weeklyBudget : Number.POSITIVE_INFINITY,
    verdict: verdictFor(total, weeklyBudget),
    costPerServing: servings > 0 ? roundMoney(total / servings) : 0,
    servings,
  };
}

export function budgetMessage(summary: BudgetSummary): string {
  switch (summary.verdict) {
    case 'over':
      return `${formatMoney(Math.abs(summary.remaining))} por encima`;
    case 'on-track':
      return `Te quedan ${formatMoney(Math.max(0, summary.remaining))}`;
    case 'under':
      return `${formatMoney(summary.remaining)} por debajo`;
  }
}
