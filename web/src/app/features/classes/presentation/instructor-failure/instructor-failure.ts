import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { InstructorSection, InstructorsState } from '../../application/instructors-state';
import { describeClassFailure } from '../class-failure-messages';

@Component({
  selector: 'app-instructor-failure',
  imports: [NzAlertModule],
  templateUrl: './instructor-failure.html',
  styleUrl: './instructor-failure.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorFailure {
  readonly section = input.required<InstructorSection>();

  private readonly state = inject(InstructorsState);

  protected readonly failure = computed(() => {
    const failure = this.state.failure();
    return failure?.section === this.section() ? failure : null;
  });
  protected readonly message = computed(() => {
    const failure = this.failure();
    return failure ? describeClassFailure(failure.code) : null;
  });
}
