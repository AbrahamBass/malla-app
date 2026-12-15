import { ClassAvailability } from '../domain/class-availability';
import { ClassSeat, ClassSession } from '../domain/class-session';
import { Instructor, InstructorOffer, InstructorPhoto } from '../domain/instructor';

export function aPhoto(changes: Partial<InstructorPhoto> = {}): InstructorPhoto {
  return {
    id: 'photo-1',
    position: 0,
    url400: 'https://cdn.test/photo-400.jpg',
    url800: 'https://cdn.test/photo-800.jpg',
    url1600: 'https://cdn.test/photo-1600.jpg',
    ...changes,
  };
}

export function anOffer(changes: Partial<InstructorOffer> = {}): InstructorOffer {
  return {
    id: 'offer-1',
    kind: 'individual',
    price: 60000,
    capacity: 1,
    isActive: true,
    ...changes,
  };
}

export function anInstructor(changes: Partial<Instructor> = {}): Instructor {
  return {
    id: 'instructor-1',
    name: 'Carlos Peña',
    bio: 'Entrenador con diez años de experiencia.',
    category: 'Pádel',
    isActive: true,
    photo: aPhoto(),
    windows: [{ weekday: 'monday', startHour: 8, endHour: 12 }],
    daysOff: [],
    offers: [anOffer(), anOffer({ id: 'offer-2', kind: 'group', price: 30000, capacity: 4 })],
    missing: [],
    ...changes,
  };
}

export function anIncompleteInstructor(changes: Partial<Instructor> = {}): Instructor {
  return anInstructor({
    id: 'instructor-2',
    name: 'Lucía Ramos',
    isActive: false,
    photo: null,
    windows: [],
    offers: [],
    missing: ['Agrega la foto del profe.', 'Define al menos una franja semanal.'],
    ...changes,
  });
}

export function aSeat(changes: Partial<ClassSeat> = {}): ClassSeat {
  return {
    id: 'seat-1',
    customerName: 'Ana Torres',
    customerPhone: '3001234567',
    status: 'confirmed',
    seatPrice: 60000,
    paid: 0,
    ...changes,
  };
}

export function aSession(changes: Partial<ClassSession> = {}): ClassSession {
  return {
    id: 'session-1',
    instructorId: 'instructor-1',
    instructorName: 'Carlos Peña',
    courtId: 'court-1',
    courtName: 'Pádel 1',
    bookingId: 'booking-1',
    date: '2026-10-08',
    startHour: 18,
    endHour: 19,
    kind: 'individual',
    capacity: 1,
    status: 'open',
    seats: [aSeat()],
    ...changes,
  };
}

export function anAvailability(changes: Partial<ClassAvailability> = {}): ClassAvailability {
  return {
    instructorId: 'instructor-1',
    date: '2026-10-08',
    slots: [
      { hour: 9, offers: [{ offerId: 'offer-1', kind: 'individual', price: 60000, seatsLeft: 1 }] },
      {
        hour: 10,
        offers: [
          { offerId: 'offer-1', kind: 'individual', price: 60000, seatsLeft: 1 },
          { offerId: 'offer-2', kind: 'group', price: 30000, seatsLeft: 3 },
        ],
      },
    ],
    ...changes,
  };
}
