import {
  formatHourRange,
  KIND_LABELS,
  SEAT_STATUS_APPEARANCE,
  SESSION_STATUS_APPEARANCE,
} from './class-labels';

describe('class labels', () => {
  it('names the kinds', () => {
    expect(KIND_LABELS).toEqual({ individual: 'Individual', group: 'Grupal' });
  });

  it('names the session statuses', () => {
    expect(SESSION_STATUS_APPEARANCE.open.label).toBe('Abierta');
    expect(SESSION_STATUS_APPEARANCE.cancelled.label).toBe('Cancelada');
  });

  it('names the seat statuses', () => {
    expect(SEAT_STATUS_APPEARANCE.held.label).toBe('Reservado');
    expect(SEAT_STATUS_APPEARANCE.confirmed.label).toBe('Confirmado');
    expect(SEAT_STATUS_APPEARANCE.cancelled.label).toBe('Cancelado');
  });

  it('formats an hour range in 12-hour labels', () => {
    expect(formatHourRange(18, 19)).toBe('6 PM – 7 PM');
    expect(formatHourRange(11, 12)).toBe('11 AM – 12 PM');
  });
});
