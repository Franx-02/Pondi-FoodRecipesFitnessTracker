import { capitalize, dayName, dayShort, formatWeekStart, weekStartFor } from '@/domain/dates';

describe('dayName / dayShort', () => {
  it('starts the week on Monday', () => {
    expect(dayName(0)).toBe('lunes');
    expect(dayShort(0)).toBe('lun');
    expect(dayName(6)).toBe('domingo');
  });

  it('wraps indexes beyond the week', () => {
    expect(dayName(7)).toBe('lunes');
    expect(dayName(8)).toBe('martes');
  });

  it('wraps negative indexes', () => {
    expect(dayName(-1)).toBe('domingo');
    expect(dayShort(-7)).toBe('lun');
  });
});

describe('capitalize', () => {
  it('upper-cases the first letter only', () => {
    expect(capitalize('lunes')).toBe('Lunes');
    expect(capitalize('miércoles')).toBe('Miércoles');
  });

  it('handles an empty string', () => {
    expect(capitalize('')).toBe('');
  });
});

describe('weekStartFor', () => {
  it('returns the same day for a Monday', () => {
    expect(weekStartFor(new Date(2026, 7, 3))).toBe('2026-08-03');
  });

  it('walks back to Monday mid-week', () => {
    expect(weekStartFor(new Date(2026, 7, 6))).toBe('2026-08-03');
  });

  it('treats Sunday as the end of the week that began six days earlier', () => {
    expect(weekStartFor(new Date(2026, 7, 9))).toBe('2026-08-03');
  });

  it('crosses a month boundary', () => {
    // Tuesday 1 September 2026 belongs to the week starting Monday 31 August.
    expect(weekStartFor(new Date(2026, 8, 1))).toBe('2026-08-31');
  });

  it('crosses a year boundary', () => {
    // Friday 1 January 2027 belongs to the week starting Monday 28 December.
    expect(weekStartFor(new Date(2027, 0, 1))).toBe('2026-12-28');
  });

  it('zero-pads months and days', () => {
    expect(weekStartFor(new Date(2026, 0, 7))).toBe('2026-01-05');
  });

  it('defaults to today', () => {
    expect(weekStartFor()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('formatWeekStart', () => {
  it('renders a readable label', () => {
    expect(formatWeekStart('2026-08-03')).toBe('lun 3 ago');
    expect(formatWeekStart('2026-12-28')).toBe('lun 28 dic');
  });

  it('returns the input unchanged when it cannot be parsed', () => {
    expect(formatWeekStart('not-a-date')).toBe('not-a-date');
    expect(formatWeekStart('')).toBe('');
  });
});
