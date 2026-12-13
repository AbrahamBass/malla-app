import { Business } from './business';

export type AccessLabel = 'trial' | 'active' | 'grace' | 'blocked' | 'suspended' | 'canceled';

export function toAccessLabel(business: Business): AccessLabel {
  if (business.status === 'suspended') {
    return 'suspended';
  }
  if (business.status === 'canceled') {
    return 'canceled';
  }
  switch (business.access) {
    case 'trial':
      return 'trial';
    case 'paid':
      return 'active';
    case 'grace':
      return 'grace';
    case 'blocked':
      return 'blocked';
  }
}
