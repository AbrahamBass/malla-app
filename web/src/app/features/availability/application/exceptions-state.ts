import { inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { IsoDate } from '../../../shared/domain/iso-date';
import { addExceptions } from '../domain/add-exceptions';
import { AvailabilityException, ExceptionRule } from '../domain/availability-exception';
import { Availability, AvailabilityRepository } from '../domain/availability-repository';
import { removeException } from '../domain/remove-exception';
import { INITIAL_EXCEPTIONS } from './initial-exceptions';

@Injectable()
export class ExceptionsState {
  private readonly repository = inject(AvailabilityRepository);
  private readonly list = signal<readonly AvailabilityException[]>(inject(INITIAL_EXCEPTIONS));
  private readonly failureCode = signal<string | null>(null);

  readonly exceptions = this.list.asReadonly();
  readonly failure = this.failureCode.asReadonly();

  async load(): Promise<void> {
    try {
      this.list.set((await this.repository.load()).exceptions);
    } catch (error) {
      this.fail(error);
    }
  }

  add(dates: readonly IsoDate[], rule: ExceptionRule): Promise<void> {
    this.list.update((exceptions) => addExceptions(exceptions, dates, rule));
    return this.confirm(() => this.repository.block(dates, rule));
  }

  remove(exception: AvailabilityException): Promise<void> {
    this.list.update((exceptions) => removeException(exceptions, exception));
    return this.confirm(() => this.repository.unblock(exception));
  }

  private async confirm(change: () => Promise<Availability>): Promise<void> {
    this.failureCode.set(null);
    try {
      this.list.set((await change()).exceptions);
    } catch (error) {
      await this.load();
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
  }
}
