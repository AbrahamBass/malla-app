import { maxDuration, quote } from './free-hours';

describe('free hours', () => {
  const hours = [
    { hour: 10, price: 100 },
    { hour: 11, price: 150 },
    { hour: 13, price: 100 },
  ];

  it('stops the duration at the first taken hour', () => {
    expect(maxDuration(hours, 10)).toBe(2);
  });

  it('allows no duration from a taken hour', () => {
    expect(maxDuration(hours, 12)).toBe(0);
  });

  it('adds the price of every booked hour', () => {
    expect(quote(hours, 10, 2)).toBe(250);
  });
});
