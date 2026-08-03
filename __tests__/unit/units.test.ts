import { formatDuration, formatPacks, formatQuantity } from '@/domain/units';

describe('formatQuantity', () => {
  it('switches grams to kilograms at 1000', () => {
    expect(formatQuantity(500, 'g')).toBe('500g');
    expect(formatQuantity(999, 'g')).toBe('999g');
    expect(formatQuantity(1000, 'g')).toBe('1kg');
    expect(formatQuantity(1500, 'g')).toBe('1.5kg');
  });

  it('switches millilitres to litres at 1000', () => {
    expect(formatQuantity(400, 'ml')).toBe('400ml');
    expect(formatQuantity(2000, 'ml')).toBe('2l');
  });

  it('pluralises countable units', () => {
    expect(formatQuantity(1, 'clove')).toBe('1 clove');
    expect(formatQuantity(3, 'clove')).toBe('3 cloves');
    expect(formatQuantity(1, 'handful')).toBe('1 handful');
    expect(formatQuantity(2, 'handful')).toBe('2 handfuls');
  });

  it('renders spoons and bare units', () => {
    expect(formatQuantity(2, 'tsp')).toBe('2 tsp');
    expect(formatQuantity(1.5, 'tbsp')).toBe('1.5 tbsp');
    expect(formatQuantity(4, 'unit')).toBe('4');
  });

  it('rounds away floating point noise', () => {
    expect(formatQuantity(149.99999, 'g')).toBe('150g');
  });
});

describe('formatPacks', () => {
  it('omits the multiplier for a single pack', () => {
    expect(formatPacks(1, 400, 'g')).toBe('400g');
  });

  it('shows the multiplier for several packs', () => {
    expect(formatPacks(2, 400, 'g')).toBe('2 × 400g');
    expect(formatPacks(3, 6, 'unit')).toBe('3 × 6');
  });
});

describe('formatDuration', () => {
  it('stays in minutes under an hour', () => {
    expect(formatDuration(45)).toBe('45 min');
  });

  it('uses whole hours where it can', () => {
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(120)).toBe('2 hr');
  });

  it('combines hours and minutes', () => {
    expect(formatDuration(95)).toBe('1 hr 35 min');
    expect(formatDuration(300)).toBe('5 hr');
  });
});
