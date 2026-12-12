import { FULL_DAY } from '../domain/rate-span';
import { aRate } from '../testing/a-rate';
import { describeRate } from './rate-format';

describe('describeRate', () => {
  it('names a weekday rate by its weekday and hours', () => {
    const rate = aRate({
      target: { kind: 'weekday', weekday: 'friday' },
      span: { kind: 'time_range', from: '18:00', to: '22:00' },
    });

    expect(describeRate(rate)).toBe('Viernes 18:00 – 22:00');
  });

  it('names a date rate by its date', () => {
    const rate = aRate({ target: { kind: 'date', date: '2026-12-24' }, span: FULL_DAY });

    expect(describeRate(rate)).toBe('24 dic 2026 Todo el día');
  });
});
