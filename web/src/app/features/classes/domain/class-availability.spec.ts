import { anAvailability } from '../testing/builders';
import { offersAt } from './class-availability';

describe('offersAt', () => {
  it('lists the offers of the chosen hour', () => {
    expect(offersAt(anAvailability(), 10).map((offer) => offer.offerId)).toEqual([
      'offer-1',
      'offer-2',
    ]);
  });

  it('is empty for an hour without slot', () => {
    expect(offersAt(anAvailability(), 15)).toEqual([]);
  });

  it('is empty without hour or availability', () => {
    expect(offersAt(anAvailability(), null)).toEqual([]);
    expect(offersAt(null, 9)).toEqual([]);
  });
});
