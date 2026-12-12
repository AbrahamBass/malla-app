import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Booking } from '../domain/booking';
import { StatusChange } from '../domain/booking-actions';
import { BookingDetail } from '../domain/booking-detail';
import { BookingPayment, NewPayment } from '../domain/booking-payment';
import { BookingRepository } from '../domain/booking-repository';
import { Court } from '../domain/court';
import { CustomerPage, CustomerQuery, CustomerSummary } from '../domain/customer';
import { CourtHours } from '../domain/free-hours';
import { NewBooking } from '../domain/new-booking';
import { aBookingDetail, aCustomer } from './builders';

const FAKE_QR = 'data:image/png;base64,QR';
const FAKE_BREB_KEY = '@sportta-fake';

function normalize(text: string): string {
  return text.toLowerCase();
}

export class FakeBookingRepository extends BookingRepository {
  rejection: string | null = null;
  detailRejection: string | null = null;
  searchRejection: string | null = null;
  readonly created: NewBooking[] = [];
  readonly changes: { readonly id: string; readonly status: StatusChange }[] = [];
  readonly customerQueries: CustomerQuery[] = [];
  readonly paymentsAdded: { readonly id: string; readonly payment: NewPayment }[] = [];
  detailsRequested = 0;
  customers: readonly CustomerSummary[] = [
    aCustomer(),
    aCustomer({ id: 'customer-2', fullName: 'Andrés Torres', phone: '3112223344' }),
    aCustomer({ id: 'customer-3', fullName: 'Laura Gómez', phone: '3109876543' }),
  ];
  searchDelay: (query: CustomerQuery) => number = () => 0;
  courtHours: readonly CourtHours[] = [
    {
      courtId: 'court-1',
      courtName: 'Cancha 1',
      hours: [
        { hour: 10, price: 80000 },
        { hour: 11, price: 90000 },
      ],
    },
  ];
  private readonly details = new Map<string, BookingDetail>();

  constructor(
    private readonly courts: readonly Court[] = [],
    private readonly bookings: readonly Booking[] = [],
  ) {
    super();
  }

  setDetail(detail: BookingDetail): void {
    this.details.set(detail.id, detail);
  }

  async listCourts(): Promise<readonly Court[]> {
    return this.courts;
  }

  async list(): Promise<readonly Booking[]> {
    return this.bookings;
  }

  async freeHours(): Promise<readonly CourtHours[]> {
    return this.courtHours;
  }

  async create(booking: NewBooking): Promise<void> {
    this.ensureAccepted();
    this.created.push(booking);
  }

  async changeStatus(id: string, status: StatusChange): Promise<void> {
    this.ensureAccepted();
    this.changes.push({ id, status });
  }

  async searchCustomers(query: CustomerQuery): Promise<CustomerPage> {
    this.customerQueries.push(query);
    const delay = this.searchDelay(query);
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    if (this.searchRejection) {
      throw new RejectedChangeError(this.searchRejection);
    }
    const term = normalize(query.search);
    const matches = this.customers.filter(
      (customer) => normalize(customer.fullName).includes(term) || customer.phone.includes(term),
    );
    return { items: matches.slice(0, query.pageSize), total: matches.length };
  }

  async detail(id: string): Promise<BookingDetail> {
    this.detailsRequested += 1;
    if (this.detailRejection) {
      throw new RejectedChangeError(this.detailRejection);
    }
    return this.findDetail(id);
  }

  async addPayment(id: string, payment: NewPayment): Promise<BookingPayment> {
    this.ensureAccepted();
    this.paymentsAdded.push({ id, payment });
    const current = this.findDetail(id);
    const isTransfer = payment.method === 'transfer';
    const created: BookingPayment = {
      id: `payment-${current.payments.length + 1}`,
      method: payment.method,
      amount: payment.amount,
      status: isTransfer ? 'pending' : 'paid',
      createdAt: new Date().toISOString(),
      paidAt: isTransfer ? null : new Date().toISOString(),
      qr: isTransfer ? FAKE_QR : null,
      brebKey: isTransfer ? FAKE_BREB_KEY : null,
    };
    const paidAmount = current.paidAmount + (isTransfer ? 0 : payment.amount);
    this.setDetail({
      ...current,
      paidAmount,
      pendingAmount: current.total - paidAmount,
      payments: [...current.payments, created],
    });
    return created;
  }

  private findDetail(id: string): BookingDetail {
    return this.details.get(id) ?? aBookingDetail({ id });
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
