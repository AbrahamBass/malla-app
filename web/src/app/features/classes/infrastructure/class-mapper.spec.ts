import { anInstructor, anOffer } from '../testing/builders';
import { toEnrollmentBody, toInstructor, toOffersBody, toScheduleBody } from './class-mapper';

describe('toInstructor', () => {
  it('turns a null bio into an empty text', () => {
    expect(toInstructor({ ...anInstructor(), bio: null }).bio).toBe('');
  });

  it('keeps the photo, windows, days off, offers and missing list', () => {
    const instructor = anInstructor({ daysOff: ['2026-12-25'], missing: ['algo'] });

    expect(toInstructor({ ...instructor, bio: instructor.bio })).toEqual(instructor);
  });
});

describe('toScheduleBody', () => {
  it('sends only the weekday and the hours of each window', () => {
    const body = toScheduleBody({
      windows: [{ weekday: 'monday', startHour: 8, endHour: 12 }],
      daysOff: ['2026-12-25'],
    });

    expect(body).toEqual({
      windows: [{ weekday: 'monday', startHour: 8, endHour: 12 }],
      daysOff: ['2026-12-25'],
    });
  });
});

describe('toOffersBody', () => {
  it('keeps the id of an existing offer and sends null for a new one', () => {
    const body = toOffersBody([anOffer(), { ...anOffer(), id: null }]);

    expect(body.offers.map((offer) => offer.id)).toEqual(['offer-1', null]);
  });
});

describe('toEnrollmentBody', () => {
  const enrollment = {
    instructorId: 'i',
    offerId: 'o',
    date: '2026-10-08',
    startHour: 9,
    customerPhone: '3001234567',
    customerName: 'Ana',
  } as const;

  it('includes the name when there is one', () => {
    expect(toEnrollmentBody(enrollment)).toEqual(enrollment);
  });

  it('leaves the name out when it is empty', () => {
    expect(toEnrollmentBody({ ...enrollment, customerName: '' })).not.toHaveProperty(
      'customerName',
    );
  });
});
