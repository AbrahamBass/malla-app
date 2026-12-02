import { createInitialWeek } from '../application/initial-week';
import { addExceptions } from '../domain/add-exceptions';
import { AvailabilityException, ExceptionRule } from '../domain/availability-exception';
import {
  Availability,
  AvailabilityRepository,
  WeeklySettings,
} from '../domain/availability-repository';
import { removeException } from '../domain/remove-exception';
import { IsoDate } from '../../../shared/domain/iso-date';

export class FakeAvailabilityRepository extends AvailabilityRepository {
  private current: Availability;

  constructor(exceptions: readonly AvailabilityException[] = []) {
    super();
    this.current = { maxDaysAhead: 5, week: createInitialWeek(), exceptions };
  }

  async load(): Promise<Availability> {
    return this.current;
  }

  async saveSchedule(settings: WeeklySettings): Promise<Availability> {
    return this.change(settings);
  }

  async block(dates: readonly IsoDate[], rule: ExceptionRule): Promise<Availability> {
    return this.change({ exceptions: addExceptions(this.current.exceptions, dates, rule) });
  }

  async unblock(exception: AvailabilityException): Promise<Availability> {
    return this.change({ exceptions: removeException(this.current.exceptions, exception) });
  }

  private change(changes: Partial<Availability>): Availability {
    this.current = { ...this.current, ...changes };
    return this.current;
  }
}
