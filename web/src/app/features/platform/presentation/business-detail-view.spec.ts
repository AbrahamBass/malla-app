import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import {
  aBlockedBusiness,
  aBusiness,
  aDetail,
  anEvent,
  anInvoice,
  aPaidBusiness,
  aSuspendedBusiness,
} from '../testing/a-business';
import { toDetailView } from './business-detail-view';

describe('toDetailView', () => {
  beforeAll(() => registerLocaleData(es));

  it('summarizes the business', () => {
    const view = toDetailView(aDetail({ business: aBusiness({ daysLeft: 10 }) }));

    expect(view).toMatchObject({
      name: 'Canchas El Golazo',
      ownerUsername: 'golazo',
      access: { label: 'Prueba', color: 'blue' },
      price: '$ 129.900',
      validUntil: '17 de enero de 2026',
      blockedAt: '22 de enero de 2026',
      daysLeft: '10',
    });
  });

  it('shows dashes for the dates the API did not give', () => {
    const business = aBusiness({ validUntil: null, blockedAt: null, ownerUsername: null });

    const view = toDetailView(aDetail({ business }));

    expect(view).toMatchObject({ validUntil: '—', blockedAt: '—', ownerUsername: '—' });
  });

  it('shows a dash instead of the days left when blocked', () => {
    expect(toDetailView(aDetail({ business: aBlockedBusiness() })).daysLeft).toBe('—');
  });

  it('allows extending the trial only while the business never paid', () => {
    expect(toDetailView(aDetail({ business: aBusiness() })).canExtendTrial).toBe(true);
    expect(toDetailView(aDetail({ business: aPaidBusiness() })).canExtendTrial).toBe(false);
  });

  it('allows suspending an active business and reactivating a suspended one', () => {
    const active = toDetailView(aDetail({ business: aBusiness() }));
    const suspended = toDetailView(aDetail({ business: aSuspendedBusiness() }));

    expect([active.canSuspend, active.canReactivate]).toEqual([true, false]);
    expect([suspended.canSuspend, suspended.canReactivate]).toEqual([false, true]);
  });

  it('tags the listing of the business', () => {
    const view = toDetailView(aDetail({ business: aBusiness({ listing: 'hidden' }) }));

    expect(view.listing).toEqual({ label: 'Oculta', color: 'red' });
  });

  it('allows hiding only a published listing and showing only a hidden one', () => {
    const published = toDetailView(aDetail({ business: aBusiness({ listing: 'published' }) }));
    const hidden = toDetailView(aDetail({ business: aBusiness({ listing: 'hidden' }) }));
    const unpublished = toDetailView(
      aDetail({ business: aBusiness({ listing: 'not_published' }) }),
    );

    expect([published.canHideListing, published.canShowListing]).toEqual([true, false]);
    expect([hidden.canHideListing, hidden.canShowListing]).toEqual([false, true]);
    expect([unpublished.canHideListing, unpublished.canShowListing]).toEqual([false, false]);
  });

  it('allows registering a payment unless the business is canceled', () => {
    expect(toDetailView(aDetail()).canRegisterPayment).toBe(true);
    const canceled = aBusiness({ status: 'canceled' });
    expect(toDetailView(aDetail({ business: canceled })).canRegisterPayment).toBe(false);
  });

  it('orders the events from newest to oldest', () => {
    const events = [
      anEvent({ type: 'trial_started', occurredAt: '2026-01-02T12:00:00Z' }),
      anEvent({ type: 'manual_payment', occurredAt: '2026-01-10T12:00:00Z' }),
      anEvent({ type: 'trial_extended', occurredAt: '2026-01-05T12:00:00Z' }),
    ];

    const view = toDetailView(aDetail({ events }));

    expect(view.events.map((event) => event.label)).toEqual([
      'Pago manual registrado',
      'Prueba extendida',
      'Prueba iniciada',
    ]);
  });

  it('flags the events that need a manual review and counts them', () => {
    const events = [
      anEvent({ type: 'duplicate_payment', detail: 'Llegaron dos pagos' }),
      anEvent({ type: 'short_payment' }),
      anEvent({ type: 'manual_payment' }),
    ];

    const view = toDetailView(aDetail({ events }));

    expect(view.reviewCount).toBe(2);
    expect(view.events.filter((event) => event.needsReview)).toHaveLength(2);
  });

  it('describes an event with its actor and detail', () => {
    const events = [anEvent({ type: 'trial_extended', detail: '+7 días', actor: 'owner' })];

    const [row] = toDetailView(aDetail({ events })).events;

    expect(row).toMatchObject({ label: 'Prueba extendida', detail: '+7 días', actor: 'owner' });
  });

  it('describes a paid invoice', () => {
    const view = toDetailView(aDetail({ invoices: [anInvoice({ method: 'manual' })] }));

    expect(view.invoices[0]).toEqual({
      id: 'inv-1',
      sequence: 1,
      amount: '$ 129.900',
      status: { label: 'Pagada', color: 'green' },
      period: '17 de enero de 2026 al 17 de febrero de 2026',
      paidAt: '15 de enero de 2026',
      method: 'Pago manual',
    });
  });

  it('shows dashes for a pending invoice without period, date or method', () => {
    const pending = anInvoice({
      status: 'pending',
      periodStart: null,
      periodEnd: null,
      paidAt: null,
      method: null,
    });

    const [row] = toDetailView(aDetail({ invoices: [pending] })).invoices;

    expect(row).toMatchObject({ period: '—', paidAt: '—', method: '—' });
  });
});
