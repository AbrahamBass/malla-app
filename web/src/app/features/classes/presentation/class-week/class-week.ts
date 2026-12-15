import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { IsoDate, weekdayOfIso } from '../../../../shared/domain/iso-date';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { formatDay } from '../../../../shared/ui/format-date';
import { WEEKDAY_LABELS } from '../../../../shared/ui/weekday-labels';
import { ClassesState } from '../../application/classes-state';
import { InstructorsState } from '../../application/instructors-state';
import { ClassSession } from '../../domain/class-session';
import { describeClassFailure } from '../class-failure-messages';
import { ClassSessionCard, SeatCancellation } from '../class-session-card/class-session-card';
import { EnrollDialog } from '../enroll-dialog/enroll-dialog';

@Component({
  selector: 'app-class-week',
  imports: [
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzIconModule,
    NzSkeletonModule,
    ClassSessionCard,
    EnrollDialog,
  ],
  templateUrl: './class-week.html',
  styleUrl: './class-week.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassWeek {
  protected readonly state = inject(ClassesState);
  private readonly instructors = inject(InstructorsState);
  private readonly confirmDialog = inject(ConfirmDialog);

  protected readonly isEnrolling = signal(false);
  protected readonly canEnroll = computed(() => this.instructors.active().length > 0);
  protected readonly rangeLabel = computed(() => {
    const { from, to } = this.state.range();
    return `${formatDay(from)} – ${formatDay(to)}`;
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeClassFailure(code) : null;
  });

  constructor() {
    void this.state.load();
  }

  protected describeDay(date: IsoDate): string {
    return `${WEEKDAY_LABELS[weekdayOfIso(date)]} ${formatDay(date)}`;
  }

  protected async cancelSeat({ seat }: SeatCancellation): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: `¿Cancelar el cupo de ${seat.customerName}?`,
      message: 'El alumno dejará de estar inscrito en la clase.',
      confirmLabel: 'Cancelar cupo',
      tone: 'danger',
    });
    if (isConfirmed) {
      await this.state.cancelSeat(seat.id);
    }
  }

  protected async cancelSession(session: ClassSession): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Cancelar esta clase?',
      message: 'Se cancelan todos los cupos y la cancha vuelve a quedar libre.',
      confirmLabel: 'Cancelar clase',
      tone: 'danger',
    });
    if (isConfirmed) {
      await this.state.cancelSession(session.id);
    }
  }
}
