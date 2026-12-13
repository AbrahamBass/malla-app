import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import {
  aBlockedBusiness,
  aBusiness,
  aPaidBusiness,
  aSuspendedBusiness,
} from '../testing/a-business';
import { toBusinessRow } from './business-row';

describe('toBusinessRow', () => {
  beforeAll(() => registerLocaleData(es));

  it('summarizes a business in trial', () => {
    expect(toBusinessRow(aBusiness({ daysLeft: 10 }))).toEqual({
      id: 'b1',
      name: 'Canchas El Golazo',
      username: 'golazo',
      access: { label: 'Prueba', color: 'blue' },
      daysLeft: '10',
      validUntil: '17 de enero de 2026',
      hasPaid: 'No',
    });
  });

  it('says a business paid at least once', () => {
    expect(toBusinessRow(aPaidBusiness()).hasPaid).toBe('Sí');
  });

  it('shows a dash instead of the days left of a blocked business', () => {
    expect(toBusinessRow(aBlockedBusiness()).daysLeft).toBe('—');
  });

  it('shows a dash instead of the days left of a suspended business', () => {
    expect(toBusinessRow(aSuspendedBusiness()).daysLeft).toBe('—');
  });

  it('tags a suspended business as suspended', () => {
    expect(toBusinessRow(aSuspendedBusiness()).access.label).toBe('Suspendido');
  });

  it('shows a dash when there is no owner or no expiry', () => {
    const row = toBusinessRow(aBusiness({ ownerUsername: null, validUntil: null }));

    expect(row.username).toBe('—');
    expect(row.validUntil).toBe('—');
  });
});
