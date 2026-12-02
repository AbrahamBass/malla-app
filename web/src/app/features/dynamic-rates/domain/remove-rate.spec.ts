import { aRate } from '../testing/a-rate';
import { removeRate } from './remove-rate';

describe('removeRate', () => {
  const monday = aRate({ span: { kind: 'time_range', from: '08:00', to: '10:00' } });
  const mondayEvening = aRate({ span: { kind: 'time_range', from: '20:00', to: '22:00' } });
  const tuesday = aRate({ target: { kind: 'weekday', weekday: 'tuesday' } });

  it('removes only the rate with the same target and span', () => {
    expect(removeRate([monday, mondayEvening, tuesday], monday)).toEqual([mondayEvening, tuesday]);
  });

  it('keeps the list when nothing matches', () => {
    expect(removeRate([mondayEvening], monday)).toEqual([mondayEvening]);
  });

  it('does not mutate the list', () => {
    const list = [monday, tuesday];

    removeRate(list, monday);

    expect(list).toHaveLength(2);
  });
});
