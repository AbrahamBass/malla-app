import { aRate } from '../testing/a-rate';
import { dateRates, ratesOfWeekday } from './rates-by-target';

const mondayEvening = aRate({ span: { kind: 'time_range', from: '20:00', to: '22:00' } });
const mondayMorning = aRate({ span: { kind: 'time_range', from: '08:00', to: '10:00' } });
const tuesday = aRate({ target: { kind: 'weekday', weekday: 'tuesday' } });
const laterDate = aRate({ target: { kind: 'date', date: '2026-12-31' } });
const earlierDate = aRate({ target: { kind: 'date', date: '2026-12-24' } });

describe('ratesOfWeekday', () => {
  it('returns the rates of that weekday sorted by start time', () => {
    const result = ratesOfWeekday([mondayEvening, tuesday, mondayMorning, laterDate], 'monday');

    expect(result).toEqual([mondayMorning, mondayEvening]);
  });

  it('returns an empty list when the weekday has no rates', () => {
    expect(ratesOfWeekday([mondayEvening], 'sunday')).toEqual([]);
  });
});

describe('dateRates', () => {
  it('returns only date rates sorted by date', () => {
    expect(dateRates([laterDate, mondayEvening, earlierDate])).toEqual([earlierDate, laterDate]);
  });

  it('returns an empty list without date rates', () => {
    expect(dateRates([mondayEvening])).toEqual([]);
  });
});
