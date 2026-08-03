import { CATALOG } from '@/data/catalog';
import { resolveSupermarket } from '@/data/supermarkets';
import { budgetMessage, summarizeBudget, verdictFor } from '@/domain/budget';
import { shoppingListTotal } from '@/domain/shopping';
import type { WeekPlan } from '@/domain/types';

const mercadona = resolveSupermarket('mercadona');

function plan(recipeIds: string[], servings = 2): WeekPlan {
  return {
    weekStart: '2026-08-03',
    meals: recipeIds.map((recipeId, dayIndex) => ({ dayIndex, recipeId, servings })),
  };
}

describe('verdictFor', () => {
  it('is under when comfortably below the budget', () => {
    expect(verdictFor(50, 100)).toBe('under');
    expect(verdictFor(84.99, 100)).toBe('under');
  });

  it('is on-track within the last 15% of the budget', () => {
    expect(verdictFor(85, 100)).toBe('on-track');
    expect(verdictFor(100, 100)).toBe('on-track');
  });

  it('is over past the budget', () => {
    expect(verdictFor(100.01, 100)).toBe('over');
  });

  it('treats a non-positive budget as over', () => {
    expect(verdictFor(0, 0)).toBe('over');
    expect(verdictFor(10, -5)).toBe('over');
  });
});

describe('summarizeBudget', () => {
  const week = plan(['carbonara', 'beef-chilli', 'shakshuka']);

  it('uses the pack-rounded shopping total', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 60);
    expect(summary.total).toBe(shoppingListTotal(week, CATALOG, mercadona));
  });

  it('reports what is left', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 60);
    expect(summary.remaining).toBeCloseTo(60 - summary.total, 2);
    expect(summary.budget).toBe(60);
  });

  it('counts servings and cost per serving', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 60);
    expect(summary.servings).toBe(6);
    expect(summary.costPerServing).toBeCloseTo(summary.total / 6, 2);
  });

  it('gives a ratio against the budget', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 60);
    expect(summary.ratio).toBeCloseTo(summary.total / 60, 5);
  });

  it('handles an empty plan without dividing by zero', () => {
    const summary = summarizeBudget(plan([]), CATALOG, mercadona, 50);
    expect(summary.total).toBe(0);
    expect(summary.servings).toBe(0);
    expect(summary.costPerServing).toBe(0);
    expect(summary.verdict).toBe('under');
  });

  it('reports an infinite ratio when there is no budget', () => {
    expect(summarizeBudget(week, CATALOG, mercadona, 0).ratio).toBe(Number.POSITIVE_INFINITY);
  });

  it('costs more at a premium retailer', () => {
    const cheap = summarizeBudget(week, CATALOG, resolveSupermarket('aldi'), 60);
    const dear = summarizeBudget(week, CATALOG, resolveSupermarket('corte-ingles'), 60);
    expect(dear.total).toBeGreaterThan(cheap.total);
    expect(dear.remaining).toBeLessThan(cheap.remaining);
  });

  it('scales with servings', () => {
    const forTwo = summarizeBudget(plan(['carbonara'], 2), CATALOG, mercadona, 60);
    const forSix = summarizeBudget(plan(['carbonara'], 6), CATALOG, mercadona, 60);
    expect(forSix.total).toBeGreaterThan(forTwo.total);
  });
});

describe('budgetMessage', () => {
  const week = plan(['carbonara']);

  it('says how much is left when under', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 200);
    expect(budgetMessage(summary)).toMatch(/por debajo$/);
  });

  it('says how much is over when over, without a minus sign', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 1);
    expect(budgetMessage(summary)).toMatch(/por encima$/);
    expect(budgetMessage(summary)).not.toContain('-');
  });

  it('says what remains when on track', () => {
    const total = shoppingListTotal(week, CATALOG, mercadona);
    const summary = summarizeBudget(week, CATALOG, mercadona, total * 1.05);
    expect(summary.verdict).toBe('on-track');
    expect(budgetMessage(summary)).toMatch(/^Te quedan /);
  });

  it('formats the amount in euros', () => {
    const summary = summarizeBudget(week, CATALOG, mercadona, 200);
    expect(budgetMessage(summary)).toContain('€');
  });
});
