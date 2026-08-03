import { createRng, hashSeed, shuffle } from '@/domain/rng';

describe('createRng', () => {
  it('produces the same sequence for the same seed', () => {
    const a = createRng(123);
    const b = createRng(123);
    const first = Array.from({ length: 20 }, () => a());
    const second = Array.from({ length: 20 }, () => b());
    expect(first).toEqual(second);
  });

  it('produces different sequences for different seeds', () => {
    expect(createRng(1)()).not.toBe(createRng(2)());
  });

  it('stays inside [0, 1)', () => {
    const rng = createRng(99);
    for (let i = 0; i < 2000; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('does not immediately repeat itself', () => {
    const rng = createRng(7);
    const values = Array.from({ length: 200 }, () => rng());
    expect(new Set(values).size).toBeGreaterThan(190);
  });
});

describe('shuffle', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  it('keeps every element exactly once', () => {
    const result = shuffle(items, createRng(5));
    expect([...result].sort((a, b) => a - b)).toEqual(items);
  });

  it('does not mutate the input', () => {
    const copy = [...items];
    shuffle(items, createRng(5));
    expect(items).toEqual(copy);
  });

  it('is deterministic for a given seed', () => {
    expect(shuffle(items, createRng(42))).toEqual(shuffle(items, createRng(42)));
  });

  it('actually reorders', () => {
    expect(shuffle(items, createRng(3))).not.toEqual(items);
  });

  it('handles empty and single-element inputs', () => {
    expect(shuffle([], createRng(1))).toEqual([]);
    expect(shuffle(['only'], createRng(1))).toEqual(['only']);
  });
});

describe('hashSeed', () => {
  it('is stable for the same string', () => {
    expect(hashSeed('carbonara')).toBe(hashSeed('carbonara'));
  });

  it('differs for different strings', () => {
    expect(hashSeed('carbonara')).not.toBe(hashSeed('shakshuka'));
  });

  it('returns a non-negative 32-bit integer', () => {
    for (const input of ['', 'a', 'a much longer ingredient identifier']) {
      const seed = hashSeed(input);
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThan(2 ** 32);
    }
  });
});
