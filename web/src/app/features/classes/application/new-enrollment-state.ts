import { inject, Injectable, signal } from '@angular/core';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { IsoDate } from '../../../shared/domain/iso-date';
import { ClassAvailability } from '../domain/class-availability';
import { NewEnrollment } from '../domain/new-enrollment';
import { ClassesState } from './classes-state';
import { EnrollStudent } from './enroll-student';
import { GetClassAvailability } from './get-class-availability';

@Injectable()
export class NewEnrollmentState {
  private readonly getAvailability = inject(GetClassAvailability);
  private readonly enrollStudent = inject(EnrollStudent);
  private readonly classes = inject(ClassesState);
  private readonly current = signal<ClassAvailability | null>(null);
  private readonly loading = signal(false);
  private readonly failed = signal(false);
  private readonly saving = signal(false);
  private readonly failureCode = signal<string | null>(null);
  private latestRequest = 0;

  readonly availability = this.current.asReadonly();
  readonly isLoadingAvailability = this.loading.asReadonly();
  readonly hasAvailabilityFailed = this.failed.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly failure = this.failureCode.asReadonly();

  async loadAvailability(instructorId: string, date: IsoDate): Promise<void> {
    const request = ++this.latestRequest;
    this.current.set(null);
    this.loading.set(true);
    this.failed.set(false);
    try {
      const availability = await this.getAvailability.execute(instructorId, date);
      if (request === this.latestRequest) {
        this.current.set(availability);
      }
    } catch {
      if (request === this.latestRequest) {
        this.failed.set(true);
      }
    } finally {
      if (request === this.latestRequest) {
        this.loading.set(false);
      }
    }
  }

  clearAvailability(): void {
    this.latestRequest++;
    this.current.set(null);
    this.loading.set(false);
    this.failed.set(false);
  }

  clearFailure(): void {
    this.failureCode.set(null);
  }

  async enroll(enrollment: NewEnrollment): Promise<boolean> {
    this.saving.set(true);
    this.failureCode.set(null);
    try {
      await this.enrollStudent.execute(enrollment);
    } catch (error) {
      this.failureCode.set(error instanceof RejectedChangeError ? error.code : 'UNKNOWN');
      return false;
    } finally {
      this.saving.set(false);
    }
    await this.classes.load();
    return true;
  }
}
