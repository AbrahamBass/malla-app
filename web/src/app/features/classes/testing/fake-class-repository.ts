import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { IsoDate } from '../../../shared/domain/iso-date';
import { ClassAvailability } from '../domain/class-availability';
import { ClassRepository } from '../domain/class-repository';
import { ClassSession } from '../domain/class-session';
import { WeekRange } from '../domain/class-week';
import { NewEnrollment } from '../domain/new-enrollment';
import { anAvailability, aSession } from './builders';

export class FakeClassRepository extends ClassRepository {
  isDown = false;
  isAvailabilityDown = false;
  rejection: string | null = null;
  availabilityResult: ClassAvailability = anAvailability();
  readonly ranges: WeekRange[] = [];
  readonly availabilityRequests: { instructorId: string; date: IsoDate }[] = [];
  readonly enrollments: NewEnrollment[] = [];
  readonly cancelledEnrollments: string[] = [];
  readonly cancelledSessions: string[] = [];
  private sessions: ClassSession[];

  constructor(initial: readonly ClassSession[] = [aSession()]) {
    super();
    this.sessions = [...initial];
  }

  async listSessions(range: WeekRange): Promise<readonly ClassSession[]> {
    this.ensureUp();
    this.ranges.push(range);
    return this.sessions.filter(
      (session) => session.date >= range.from && session.date <= range.to,
    );
  }

  async availability(instructorId: string, date: IsoDate): Promise<ClassAvailability> {
    if (this.isAvailabilityDown) {
      throw new Error('down');
    }
    this.availabilityRequests.push({ instructorId, date });
    return this.availabilityResult;
  }

  async enroll(enrollment: NewEnrollment): Promise<void> {
    this.ensureUp();
    this.ensureAccepted();
    this.enrollments.push(enrollment);
  }

  async cancelEnrollment(id: string): Promise<void> {
    this.ensureUp();
    this.ensureAccepted();
    this.cancelledEnrollments.push(id);
    this.sessions = this.sessions.map((session) => ({
      ...session,
      seats: session.seats.map((seat) =>
        seat.id === id ? { ...seat, status: 'cancelled' } : seat,
      ),
    }));
  }

  async cancelSession(id: string): Promise<void> {
    this.ensureUp();
    this.ensureAccepted();
    this.cancelledSessions.push(id);
    this.sessions = this.sessions.map((session) =>
      session.id === id
        ? {
            ...session,
            status: 'cancelled',
            seats: session.seats.map((seat) => ({ ...seat, status: 'cancelled' })),
          }
        : session,
    );
  }

  private ensureUp(): void {
    if (this.isDown) {
      throw new Error('down');
    }
  }

  private ensureAccepted(): void {
    if (this.rejection) {
      throw new RejectedChangeError(this.rejection);
    }
  }
}
