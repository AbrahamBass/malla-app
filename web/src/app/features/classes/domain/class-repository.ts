import { IsoDate } from '../../../shared/domain/iso-date';
import { ClassAvailability } from './class-availability';
import { ClassSession } from './class-session';
import { WeekRange } from './class-week';
import { NewEnrollment } from './new-enrollment';

export abstract class ClassRepository {
  abstract listSessions(range: WeekRange): Promise<readonly ClassSession[]>;
  abstract availability(instructorId: string, date: IsoDate): Promise<ClassAvailability>;
  abstract enroll(enrollment: NewEnrollment): Promise<void>;
  abstract cancelEnrollment(id: string): Promise<void>;
  abstract cancelSession(id: string): Promise<void>;
}
