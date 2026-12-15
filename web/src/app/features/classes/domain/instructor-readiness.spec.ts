import { anIncompleteInstructor, anInstructor, anOffer } from '../testing/builders';
import {
  activeInstructors,
  activeOffers,
  isReadyToActivate,
  pendingRequirements,
} from './instructor-readiness';

describe('isReadyToActivate', () => {
  it('is true when the API reports nothing missing', () => {
    expect(isReadyToActivate(anInstructor({ isActive: false, missing: [] }))).toBe(true);
  });

  it('is false while something is missing', () => {
    expect(isReadyToActivate(anIncompleteInstructor())).toBe(false);
  });
});

describe('pendingRequirements', () => {
  it('lists what an inactive instructor still needs', () => {
    expect(pendingRequirements(anIncompleteInstructor())).toEqual([
      'Agrega la foto del profe.',
      'Define al menos una franja semanal.',
    ]);
  });

  it('lists nothing for an active instructor', () => {
    expect(pendingRequirements(anInstructor({ missing: ['algo'] }))).toEqual([]);
  });
});

describe('activeInstructors', () => {
  it('keeps only the active ones', () => {
    const active = anInstructor();

    expect(activeInstructors([active, anIncompleteInstructor()])).toEqual([active]);
  });
});

describe('activeOffers', () => {
  it('drops the inactive offers', () => {
    const active = anOffer({ id: 'a' });
    const instructor = anInstructor({ offers: [active, anOffer({ id: 'b', isActive: false })] });

    expect(activeOffers(instructor)).toEqual([active]);
  });
});
