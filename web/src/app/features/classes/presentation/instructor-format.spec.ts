import { anInstructor, anOffer } from '../testing/builders';
import { NO_OFFERS_LABEL, summarizeOffers } from './instructor-format';

describe('summarizeOffers', () => {
  it('lists the price of each active offer, with the seats of the group ones', () => {
    expect(summarizeOffers(anInstructor())).toBe(
      'Individual $ 60.000 · Grupal $ 30.000 (hasta 4 alumnos)',
    );
  });

  it('leaves out the inactive offers', () => {
    const instructor = anInstructor({
      offers: [anOffer(), anOffer({ id: 'x', kind: 'group', capacity: 3, isActive: false })],
    });

    expect(summarizeOffers(instructor)).toBe('Individual $ 60.000');
  });

  it('says when there is no active offer', () => {
    expect(summarizeOffers(anInstructor({ offers: [] }))).toBe(NO_OFFERS_LABEL);
  });
});
