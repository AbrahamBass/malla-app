import { InjectionToken } from '@angular/core';
import { Booking } from '../domain/booking';
import { Court } from '../domain/court';

export const INITIAL_COURTS = new InjectionToken<readonly Court[]>('INITIAL_COURTS', {
  factory: () => [],
});

export const INITIAL_BOOKINGS = new InjectionToken<readonly Booking[]>('INITIAL_BOOKINGS', {
  factory: () => [],
});
