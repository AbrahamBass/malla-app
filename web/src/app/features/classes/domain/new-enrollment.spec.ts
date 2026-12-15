import { findEnrollmentIssue, NewEnrollment, normalizeEnrollment } from './new-enrollment';

function anEnrollment(changes: Partial<NewEnrollment> = {}): NewEnrollment {
  return {
    instructorId: 'instructor-1',
    offerId: 'offer-1',
    date: '2026-10-08',
    startHour: 9,
    customerPhone: '3001234567',
    customerName: 'Ana Torres',
    ...changes,
  };
}

describe('findEnrollmentIssue', () => {
  it.each(['3001234567', '300 123 4567', '+57 300 123 4567', '(300) 123-4567'])(
    'accepts the phone %s',
    (customerPhone) => {
      expect(findEnrollmentIssue(anEnrollment({ customerPhone }))).toBeNull();
    },
  );

  it.each(['', '123', 'abc1234567', '30012345678901234567890'])(
    'rejects the phone "%s"',
    (customerPhone) => {
      expect(findEnrollmentIssue(anEnrollment({ customerPhone }))).toBe('PHONE_INVALID');
    },
  );

  it('does not need a name', () => {
    expect(findEnrollmentIssue(anEnrollment({ customerName: '' }))).toBeNull();
  });
});

describe('normalizeEnrollment', () => {
  it('trims the phone and the name', () => {
    expect(
      normalizeEnrollment(anEnrollment({ customerPhone: ' 3001234567 ', customerName: ' Ana ' })),
    ).toEqual(anEnrollment({ customerName: 'Ana' }));
  });
});
