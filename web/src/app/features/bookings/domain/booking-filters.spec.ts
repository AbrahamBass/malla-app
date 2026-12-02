import { aBooking } from '../testing/builders';
import { datesWithBookings, filterBookings } from './booking-filters';

const mondayCourtOne = aBooking({ id: 'a', date: '2026-10-05', courtId: 'court-1' });
const mondayCourtTwo = aBooking({ id: 'b', date: '2026-10-05', courtId: 'court-2' });
const tuesdayCourtOne = aBooking({ id: 'c', date: '2026-10-06', courtId: 'court-1' });
const nextWeek = aBooking({ id: 'd', date: '2026-10-12', courtId: 'court-1' });
const all = [mondayCourtOne, mondayCourtTwo, tuesdayCourtOne, nextWeek];

describe('filterBookings', () => {
  it('keeps only the bookings of the dates and courts', () => {
    const result = filterBookings(all, ['2026-10-05', '2026-10-06'], ['court-1']);

    expect(result).toEqual([mondayCourtOne, tuesdayCourtOne]);
  });

  it('returns nothing when no court is selected', () => {
    expect(filterBookings(all, ['2026-10-05'], [])).toEqual([]);
  });

  it('returns nothing when no date matches', () => {
    expect(filterBookings(all, ['2026-11-01'], ['court-1', 'court-2'])).toEqual([]);
  });
});

describe('datesWithBookings', () => {
  it('lists each date once, sorted', () => {
    expect(datesWithBookings(all, ['court-1', 'court-2'])).toEqual([
      '2026-10-05',
      '2026-10-06',
      '2026-10-12',
    ]);
  });

  it('only counts the selected courts', () => {
    expect(datesWithBookings(all, ['court-2'])).toEqual(['2026-10-05']);
  });
});
