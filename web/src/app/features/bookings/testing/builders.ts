import { Booking } from '../domain/booking';
import { Court } from '../domain/court';

export function aBooking(changes: Partial<Booking> = {}): Booking {
  return {
    id: 'booking-1',
    courtId: 'court-1',
    customerName: 'Laura Gómez',
    date: '2026-10-08',
    from: '18:00',
    to: '19:00',
    status: 'confirmed',
    total: 80000,
    ...changes,
  };
}

export function aCourt(changes: Partial<Court> = {}): Court {
  return { id: 'court-1', name: 'Cancha 1', category: 'Fútbol', colorIndex: 1, ...changes };
}
