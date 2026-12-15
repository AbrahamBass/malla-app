import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { Session } from '../../../../core/session/session';
import { InstructorsState } from '../../application/instructors-state';
import { ClassWeek } from '../class-week/class-week';
import { InstructorList } from '../instructor-list/instructor-list';

@Component({
  selector: 'app-classes-page',
  imports: [NzTabsModule, ClassWeek, InstructorList],
  templateUrl: './classes-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassesPage {
  protected readonly isAdmin = inject(Session).isAdmin;

  constructor() {
    void inject(InstructorsState).load();
  }
}
