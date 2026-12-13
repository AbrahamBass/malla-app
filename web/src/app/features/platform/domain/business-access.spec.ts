import {
  aBlockedBusiness,
  aBusiness,
  aPaidBusiness,
  aSuspendedBusiness,
} from '../testing/a-business';
import { toAccessLabel } from './business-access';

describe('toAccessLabel', () => {
  it('labels a business in trial', () => {
    expect(toAccessLabel(aBusiness())).toBe('trial');
  });

  it('labels a paid business as active', () => {
    expect(toAccessLabel(aPaidBusiness())).toBe('active');
  });

  it('labels the grace period', () => {
    expect(toAccessLabel(aBusiness({ access: 'grace' }))).toBe('grace');
  });

  it('labels a business blocked for non payment', () => {
    expect(toAccessLabel(aBlockedBusiness())).toBe('blocked');
  });

  it('labels a suspended business as suspended even though its access is blocked', () => {
    expect(toAccessLabel(aSuspendedBusiness())).toBe('suspended');
  });

  it('labels a canceled business as canceled', () => {
    expect(toAccessLabel(aBusiness({ status: 'canceled', access: 'blocked' }))).toBe('canceled');
  });
});
