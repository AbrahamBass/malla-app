import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { InstructorsState } from '../../application/instructors-state';
import { InstructorDataSection } from '../instructor-data-section/instructor-data-section';
import { InstructorOffersSection } from '../instructor-offers-section/instructor-offers-section';
import { InstructorPhotoSection } from '../instructor-photo-section/instructor-photo-section';
import { InstructorScheduleSection } from '../instructor-schedule-section/instructor-schedule-section';

@Component({
  selector: 'app-instructor-editor',
  imports: [
    NzButtonModule,
    NzDividerModule,
    NzModalModule,
    InstructorDataSection,
    InstructorOffersSection,
    InstructorPhotoSection,
    InstructorScheduleSection,
  ],
  templateUrl: './instructor-editor.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorEditor {
  readonly instructorId = input.required<string | null>();
  readonly closed = output();

  private readonly state = inject(InstructorsState);

  protected readonly instructor = computed(() => this.state.byId(this.instructorId()));
}
