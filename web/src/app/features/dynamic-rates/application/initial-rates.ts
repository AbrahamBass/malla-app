import { InjectionToken } from '@angular/core';
import { isoDateInDays } from '../../../shared/domain/iso-date';
import { DynamicRate } from '../domain/dynamic-rate';
import { FULL_DAY } from '../domain/rate-span';

export function createInitialRates(): readonly DynamicRate[] {
  return [
    {
      target: { kind: 'weekday', weekday: 'monday' },
      span: { kind: 'time_range', from: '20:00', to: '22:00' },
      pricePerHour: 90000,
    },
    {
      target: { kind: 'weekday', weekday: 'friday' },
      span: { kind: 'time_range', from: '18:00', to: '22:00' },
      pricePerHour: 100000,
    },
    { target: { kind: 'weekday', weekday: 'saturday' }, span: FULL_DAY, pricePerHour: 80000 },
    { target: { kind: 'weekday', weekday: 'sunday' }, span: FULL_DAY, pricePerHour: 80000 },
    {
      target: { kind: 'date', date: isoDateInDays(10) },
      span: { kind: 'time_range', from: '18:00', to: '22:00' },
      pricePerHour: 120000,
    },
  ];
}

export const INITIAL_DYNAMIC_RATES = new InjectionToken<readonly DynamicRate[]>(
  'INITIAL_DYNAMIC_RATES',
  { factory: createInitialRates },
);
