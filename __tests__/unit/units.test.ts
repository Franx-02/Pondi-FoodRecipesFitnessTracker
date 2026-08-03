import { formatDuration, formatNumber, formatPacks, formatQuantity } from '@/domain/units';

describe('formatNumber', () => {
  it('uses a comma for decimals', () => {
    expect(formatNumber(1.5)).toBe('1,5');
    expect(formatNumber(0.25)).toBe('0,25');
  });

  it('leaves whole numbers alone', () => {
    expect(formatNumber(3)).toBe('3');
    expect(formatNumber(1000)).toBe('1000');
  });

  it('rounds to two decimals', () => {
    expect(formatNumber(1.239)).toBe('1,24');
  });
});

describe('formatQuantity', () => {
  it('switches grams to kilograms at 1000', () => {
    expect(formatQuantity(500, 'g')).toBe('500 g');
    expect(formatQuantity(999, 'g')).toBe('999 g');
    expect(formatQuantity(1000, 'g')).toBe('1 kg');
    expect(formatQuantity(1500, 'g')).toBe('1,5 kg');
  });

  it('switches millilitres to litres at 1000', () => {
    expect(formatQuantity(400, 'ml')).toBe('400 ml');
    expect(formatQuantity(2000, 'ml')).toBe('2 l');
  });

  it('pluralises countable units', () => {
    expect(formatQuantity(1, 'clove')).toBe('1 diente');
    expect(formatQuantity(3, 'clove')).toBe('3 dientes');
    expect(formatQuantity(1, 'handful')).toBe('1 puñado');
    expect(formatQuantity(2, 'handful')).toBe('2 puñados');
    expect(formatQuantity(1, 'unit')).toBe('1 ud');
    expect(formatQuantity(4, 'unit')).toBe('4 uds');
  });

  it('renders spoons', () => {
    expect(formatQuantity(2, 'tsp')).toBe('2 cdta');
    expect(formatQuantity(1.5, 'tbsp')).toBe('1,5 cda');
  });

  it('rounds away floating point noise', () => {
    expect(formatQuantity(149.99999, 'g')).toBe('150 g');
  });
});

describe('formatPacks', () => {
  it('omits the multiplier for a single pack', () => {
    expect(formatPacks(1, 400, 'g')).toBe('400 g');
  });

  it('shows the multiplier for several packs', () => {
    expect(formatPacks(2, 400, 'g')).toBe('2 × 400 g');
    expect(formatPacks(3, 6, 'unit')).toBe('3 × 6 uds');
  });
});

describe('formatDuration', () => {
  it('stays in minutes under an hour', () => {
    expect(formatDuration(45)).toBe('45 min');
  });

  it('uses whole hours where it can', () => {
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(120)).toBe('2 h');
  });

  it('combines hours and minutes', () => {
    expect(formatDuration(95)).toBe('1 h 35 min');
    expect(formatDuration(300)).toBe('5 h');
  });
});
