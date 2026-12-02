import { InjectionToken } from '@angular/core';
import { addDaysToIso, startOfWeekIso, toIsoDate } from '../../../shared/domain/iso-date';
import { TimeOfDay } from '../../../shared/domain/time-of-day';
import { Booking, BookingStatus } from '../domain/booking';
import { Court } from '../domain/court';

interface SampleBooking {
  readonly dayOffset: number;
  readonly courtId: string;
  readonly from: TimeOfDay;
  readonly to: TimeOfDay;
  readonly customerName: string;
  readonly status: BookingStatus;
  readonly total: number;
}

const SAMPLE_BOOKINGS: readonly SampleBooking[] = [
  {
    dayOffset: 0,
    courtId: 'court-1',
    from: '18:00',
    to: '19:00',
    customerName: 'Carlos Ruiz',
    status: 'confirmed',
    total: 80000,
  },
  {
    dayOffset: 0,
    courtId: 'court-3',
    from: '19:00',
    to: '20:30',
    customerName: 'Ana Torres',
    status: 'completed',
    total: 90000,
  },
  {
    dayOffset: 1,
    courtId: 'court-2',
    from: '20:00',
    to: '21:00',
    customerName: 'Los Halcones',
    status: 'confirmed',
    total: 90000,
  },
  {
    dayOffset: 1,
    courtId: 'court-1',
    from: '20:00',
    to: '22:00',
    customerName: 'Mateo Díaz',
    status: 'pending',
    total: 180000,
  },
  {
    dayOffset: 2,
    courtId: 'court-4',
    from: '09:00',
    to: '10:00',
    customerName: 'Sofía Peña',
    status: 'confirmed',
    total: 50000,
  },
  {
    dayOffset: 2,
    courtId: 'court-1',
    from: '18:00',
    to: '19:00',
    customerName: 'Andrés Lugo',
    status: 'confirmed',
    total: 80000,
  },
  {
    dayOffset: 2,
    courtId: 'court-2',
    from: '18:00',
    to: '19:00',
    customerName: 'Nicolás Vega',
    status: 'confirmed',
    total: 80000,
  },
  {
    dayOffset: 2,
    courtId: 'court-3',
    from: '18:00',
    to: '19:30',
    customerName: 'Paula Rincón',
    status: 'pending',
    total: 90000,
  },
  {
    dayOffset: 3,
    courtId: 'court-1',
    from: '17:00',
    to: '18:00',
    customerName: 'Julián Mora',
    status: 'cancelled',
    total: 80000,
  },
  {
    dayOffset: 3,
    courtId: 'court-1',
    from: '17:00',
    to: '18:00',
    customerName: 'Diana León',
    status: 'confirmed',
    total: 80000,
  },
  {
    dayOffset: 3,
    courtId: 'court-3',
    from: '20:00',
    to: '21:30',
    customerName: 'Club Pádel Norte',
    status: 'pending',
    total: 120000,
  },
  {
    dayOffset: 4,
    courtId: 'court-1',
    from: '19:00',
    to: '20:00',
    customerName: 'Camilo Ortiz',
    status: 'confirmed',
    total: 100000,
  },
  {
    dayOffset: 4,
    courtId: 'court-2',
    from: '19:00',
    to: '21:00',
    customerName: 'Valentina Ríos',
    status: 'confirmed',
    total: 200000,
  },
  {
    dayOffset: 4,
    courtId: 'court-4',
    from: '18:00',
    to: '19:00',
    customerName: 'Pablo Gil',
    status: 'no_show',
    total: 50000,
  },
  {
    dayOffset: 5,
    courtId: 'court-1',
    from: '10:00',
    to: '11:00',
    customerName: 'Luis Herrera',
    status: 'confirmed',
    total: 80000,
  },
  {
    dayOffset: 5,
    courtId: 'court-2',
    from: '10:00',
    to: '12:00',
    customerName: 'Torneo Infantil',
    status: 'confirmed',
    total: 160000,
  },
  {
    dayOffset: 5,
    courtId: 'court-3',
    from: '16:00',
    to: '17:30',
    customerName: 'Marta Salcedo',
    status: 'pending',
    total: 90000,
  },
  {
    dayOffset: 8,
    courtId: 'court-1',
    from: '18:00',
    to: '19:00',
    customerName: 'Carlos Ruiz',
    status: 'confirmed',
    total: 80000,
  },
  {
    dayOffset: 9,
    courtId: 'court-4',
    from: '17:00',
    to: '18:00',
    customerName: 'Sofía Peña',
    status: 'pending',
    total: 50000,
  },
];

export function createSampleCourts(): readonly Court[] {
  return [
    { id: 'court-1', name: 'Cancha 1', category: 'Fútbol', colorIndex: 1 },
    { id: 'court-2', name: 'Cancha 2', category: 'Fútbol', colorIndex: 2 },
    { id: 'court-3', name: 'Pádel A', category: 'Pádel', colorIndex: 3 },
    { id: 'court-4', name: 'Tenis 1', category: 'Tenis', colorIndex: 4 },
  ];
}

export function createSampleBookings(today: Date = new Date()): readonly Booking[] {
  const monday = startOfWeekIso(toIsoDate(today));
  return SAMPLE_BOOKINGS.map(({ dayOffset, ...booking }, index) => ({
    ...booking,
    id: `booking-${index + 1}`,
    date: addDaysToIso(monday, dayOffset),
  }));
}

export const INITIAL_COURTS = new InjectionToken<readonly Court[]>('INITIAL_COURTS', {
  factory: createSampleCourts,
});

export const INITIAL_BOOKINGS = new InjectionToken<readonly Booking[]>('INITIAL_BOOKINGS', {
  factory: () => createSampleBookings(),
});
