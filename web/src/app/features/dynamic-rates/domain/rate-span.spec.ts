import { FULL_DAY, isSameSpan, isValidSpan, RateSpan, spansOverlap } from './rate-span';

const range = (from: `${number}:${number}`, to: `${number}:${number}`): RateSpan => ({
  kind: 'time_range',
  from,
  to,
});

describe('isValidSpan', () => {
  it('accepts a full day', () => {
    expect(isValidSpan(FULL_DAY)).toBe(true);
  });

  it('accepts a range that ends after it starts', () => {
    expect(isValidSpan(range('20:00', '22:00'))).toBe(true);
  });

  it('rejects an empty or reversed range', () => {
    expect(isValidSpan(range('20:00', '20:00'))).toBe(false);
    expect(isValidSpan(range('22:00', '20:00'))).toBe(false);
  });
});

describe('spansOverlap', () => {
  it('overlaps a full day with a full day', () => {
    expect(spansOverlap(FULL_DAY, FULL_DAY)).toBe(true);
  });

  it('overlaps a full day with any range', () => {
    expect(spansOverlap(FULL_DAY, range('08:00', '09:00'))).toBe(true);
    expect(spansOverlap(range('23:00', '23:45'), FULL_DAY)).toBe(true);
  });

  it('overlaps ranges that cross each other', () => {
    expect(spansOverlap(range('18:00', '22:00'), range('20:00', '23:00'))).toBe(true);
  });

  it('overlaps a range nested inside another', () => {
    expect(spansOverlap(range('08:00', '22:00'), range('10:00', '12:00'))).toBe(true);
  });

  it('does not overlap ranges that only touch', () => {
    expect(spansOverlap(range('18:00', '20:00'), range('20:00', '22:00'))).toBe(false);
  });

  it('does not overlap separate ranges', () => {
    expect(spansOverlap(range('08:00', '10:00'), range('14:00', '16:00'))).toBe(false);
  });
});

describe('isSameSpan', () => {
  it('compares full days and ranges by their limits', () => {
    expect(isSameSpan(FULL_DAY, FULL_DAY)).toBe(true);
    expect(isSameSpan(range('18:00', '20:00'), range('18:00', '20:00'))).toBe(true);
    expect(isSameSpan(range('18:00', '20:00'), range('18:00', '21:00'))).toBe(false);
    expect(isSameSpan(FULL_DAY, range('18:00', '20:00'))).toBe(false);
  });
});
