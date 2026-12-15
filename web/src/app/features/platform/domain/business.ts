export type BusinessStatus = 'active' | 'suspended' | 'canceled';

export type BusinessAccess = 'trial' | 'paid' | 'grace' | 'blocked';

export type BusinessBlockReason = 'unpaid' | 'suspended' | 'canceled';

export type BusinessListing = 'not_published' | 'published' | 'hidden';

export interface Business {
  readonly id: string;
  readonly name: string;
  readonly ownerUsername: string | null;
  readonly createdAt: string;
  readonly status: BusinessStatus;
  readonly access: BusinessAccess;
  readonly blockReason: BusinessBlockReason | null;
  readonly validUntil: string | null;
  readonly blockedAt: string | null;
  readonly daysLeft: number;
  readonly monthlyPrice: number;
  readonly hasPaid: boolean;
  readonly listing: BusinessListing;
}
