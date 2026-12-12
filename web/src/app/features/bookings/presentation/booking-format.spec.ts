import { aBooking, aCourt } from '../testing/builders';
import { courtColor, describeBooking, describeTimes, STATUS_LABELS } from './booking-format';

describe('courtColor', () => {
  it('points to the palette token of the court color index', () => {
    expect(courtColor(aCourt({ colorIndex: 1 }))).toBe('var(--court-color-1)');
    expect(courtColor(aCourt({ colorIndex: 6 }))).toBe('var(--court-color-6)');
  });

  it('reuses the palette cyclically beyond six courts', () => {
    expect(courtColor(aCourt({ colorIndex: 7 }))).toBe('var(--court-color-1)');
    expect(courtColor(aCourt({ colorIndex: 9 }))).toBe('var(--court-color-3)');
  });
});

describe('describeTimes', () => {
  it('joins the start and end with a dash', () => {
    expect(describeTimes(aBooking({ from: '18:00', to: '19:30' }))).toBe('6:00 PM – 7:30 PM');
  });
});

describe('describeBooking', () => {
  it('names the customer, court, hours and status', () => {
    const description = describeBooking(
      aBooking({ customerName: 'Ana Torres', status: 'pending' }),
      aCourt({ name: 'Pádel A' }),
    );

    expect(description).toBe('Ana Torres, Pádel A, 6:00 PM – 7:00 PM, Pendiente');
  });
});

describe('STATUS_LABELS', () => {
  it('has a Spanish label for every status', () => {
    expect(STATUS_LABELS).toEqual({
      pending: 'Pendiente',
      confirmed: 'Confirmada',
      completed: 'Completada',
      cancelled: 'Cancelada',
      no_show: 'No asistió',
    });
  });
});
