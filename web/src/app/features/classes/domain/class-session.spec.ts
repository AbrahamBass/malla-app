import { aSeat, aSession } from '../testing/builders';
import { canCancelSeat, isSessionOpen, seatsTaken } from './class-session';

describe('seatsTaken', () => {
  it('counts held and confirmed seats but not cancelled ones', () => {
    const session = aSession({
      seats: [
        aSeat({ id: '1', status: 'held' }),
        aSeat({ id: '2', status: 'confirmed' }),
        aSeat({ id: '3', status: 'cancelled' }),
      ],
    });

    expect(seatsTaken(session)).toBe(2);
  });

  it('is zero without seats', () => {
    expect(seatsTaken(aSession({ seats: [] }))).toBe(0);
  });
});

describe('isSessionOpen', () => {
  it('tells open sessions from cancelled ones', () => {
    expect(isSessionOpen(aSession())).toBe(true);
    expect(isSessionOpen(aSession({ status: 'cancelled' }))).toBe(false);
  });
});

describe('canCancelSeat', () => {
  it('allows cancelling a live seat of an open session', () => {
    expect(canCancelSeat(aSession(), aSeat({ status: 'held' }))).toBe(true);
  });

  it('does not allow cancelling a seat that is already cancelled', () => {
    expect(canCancelSeat(aSession(), aSeat({ status: 'cancelled' }))).toBe(false);
  });

  it('does not allow cancelling a seat of a cancelled session', () => {
    expect(canCancelSeat(aSession({ status: 'cancelled' }), aSeat())).toBe(false);
  });
});
