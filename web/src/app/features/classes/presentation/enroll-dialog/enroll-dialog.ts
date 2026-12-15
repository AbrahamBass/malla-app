import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { fromIsoDate, toIsoDate } from '../../../../shared/domain/iso-date';
import { formatPrice } from '../../../../shared/ui/format-price';
import { INITIAL_CLASS_DATE } from '../../application/initial-class-date';
import { InstructorsState } from '../../application/instructors-state';
import { NewEnrollmentState } from '../../application/new-enrollment-state';
import { offersAt, SlotOffer } from '../../domain/class-availability';
import { NewEnrollment, PHONE_PATTERN } from '../../domain/new-enrollment';
import { describeClassFailure } from '../class-failure-messages';
import { formatHourRange, KIND_LABELS } from '../class-labels';

const STALE_AVAILABILITY_CODES: readonly string[] = [
  'TIME_CONFLICT',
  'CLASS_FULL',
  'CLASS_OFFER_MISMATCH',
];

function describeSlotOffer(offer: SlotOffer): string {
  const seats = offer.seatsLeft === 1 ? '1 cupo' : `${offer.seatsLeft} cupos`;
  return `${KIND_LABELS[offer.kind]} · ${formatPrice(offer.price)} · ${seats}`;
}

@Component({
  selector: 'app-enroll-dialog',
  imports: [
    FormsModule,
    NzAlertModule,
    NzButtonModule,
    NzDatePickerModule,
    NzFormModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzSkeletonModule,
  ],
  templateUrl: './enroll-dialog.html',
  styleUrl: './enroll-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnrollDialog {
  readonly isOpen = model(false);

  protected readonly state = inject(NewEnrollmentState);
  protected readonly instructors = inject(InstructorsState);
  private readonly today = inject(INITIAL_CLASS_DATE);

  protected readonly instructorId = signal<string | null>(null);
  protected readonly date = signal<Date | null>(null);
  protected readonly startHour = signal<number | null>(null);
  protected readonly offerId = signal<string | null>(null);
  protected readonly phone = signal('');
  protected readonly name = signal('');

  protected readonly hourOptions = computed(() =>
    (this.state.availability()?.slots ?? []).map(({ hour }) => ({
      value: hour,
      label: formatHourRange(hour, hour + 1),
    })),
  );
  protected readonly offerOptions = computed(() =>
    offersAt(this.state.availability(), this.startHour()).map((offer) => ({
      value: offer.offerId,
      label: describeSlotOffer(offer),
    })),
  );
  protected readonly hasNoSlots = computed(
    () => this.state.availability() !== null && this.hourOptions().length === 0,
  );
  protected readonly isPhoneInvalid = computed(() => {
    const phone = this.phone().trim();
    return phone !== '' && !PHONE_PATTERN.test(phone);
  });
  private readonly enrollment = computed<NewEnrollment | null>(() => {
    const instructorId = this.instructorId();
    const date = this.date();
    const startHour = this.startHour();
    const offerId = this.offerId();
    const phone = this.phone();
    if (
      !instructorId ||
      !date ||
      startHour === null ||
      !offerId ||
      !PHONE_PATTERN.test(phone.trim())
    ) {
      return null;
    }
    return {
      instructorId,
      offerId,
      date: toIsoDate(date),
      startHour,
      customerPhone: phone,
      customerName: this.name(),
    };
  });
  protected readonly canSubmit = computed(
    () => this.enrollment() !== null && !this.state.isSaving(),
  );
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeClassFailure(code) : null;
  });

  protected readonly isPastDay = (date: Date): boolean => toIsoDate(date) < this.today;

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        untracked(() => this.reset());
      }
    });
  }

  protected changeInstructor(id: string | null): void {
    this.instructorId.set(id);
    void this.refreshAvailability();
  }

  protected changeDate(date: Date | null): void {
    this.date.set(date);
    void this.refreshAvailability();
  }

  protected changeHour(hour: number | null): void {
    this.startHour.set(hour);
    const offers = offersAt(this.state.availability(), hour);
    this.offerId.set(offers.length === 1 ? offers[0].offerId : null);
  }

  protected async submit(): Promise<void> {
    const enrollment = this.enrollment();
    if (enrollment === null || !this.canSubmit()) {
      return;
    }
    if (await this.state.enroll(enrollment)) {
      this.isOpen.set(false);
      return;
    }
    if (STALE_AVAILABILITY_CODES.includes(this.state.failure() ?? '')) {
      await this.refreshAvailability();
    }
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  private async refreshAvailability(): Promise<void> {
    this.startHour.set(null);
    this.offerId.set(null);
    const instructorId = this.instructorId();
    const date = this.date();
    if (instructorId === null || date === null) {
      this.state.clearAvailability();
      return;
    }
    await this.state.loadAvailability(instructorId, toIsoDate(date));
  }

  private reset(): void {
    this.instructorId.set(null);
    this.date.set(fromIsoDate(this.today));
    this.startHour.set(null);
    this.offerId.set(null);
    this.phone.set('');
    this.name.set('');
    this.state.clearAvailability();
    this.state.clearFailure();
  }
}
