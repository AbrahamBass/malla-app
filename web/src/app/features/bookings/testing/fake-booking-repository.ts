import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { Booking } from '../domain/booking';
import { StatusChange } from '../domain/booking-actions';
import { BookingRepository } from '../domain/booking-repository';
import { Court } from '../domain/court';
import { CourtHours } from '../domain/free-hours';
import { NewBooking } from '../domain/new-booking';

export class FakeBookingRepository extends BookingRepository {
  rejection: string | null = null;
  readonly created: NewBooking[] = [];
  readonly changes: { readonly id: string; readonly status: StatusChange }[] = [];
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

  constructor(
    private readonly courts: readonly Court[] = [],
    private readonly bookings: readonly Booking[] = [],
  ) {
    super();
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

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
