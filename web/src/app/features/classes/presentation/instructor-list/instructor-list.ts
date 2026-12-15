import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import { InstructorCard } from '../instructor-card/instructor-card';
import { InstructorEditor } from '../instructor-editor/instructor-editor';
import { NewInstructorDialog } from '../new-instructor-dialog/new-instructor-dialog';

@Component({
  selector: 'app-instructor-list',
  imports: [
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzGridModule,
    NzIconModule,
    NzSkeletonModule,
    InstructorCard,
    InstructorEditor,
    NewInstructorDialog,
  ],
  templateUrl: './instructor-list.html',
  styleUrl: './instructor-list.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorList {
  protected readonly state = inject(InstructorsState);

  protected readonly isCreating = signal(false);
  protected readonly editedId = signal<string | null>(null);
  protected readonly isEmpty = computed(() => this.state.items().length === 0);

  protected edit(instructor: Instructor): void {
    this.state.clearFailure();
    this.editedId.set(instructor.id);
  }

  protected stopEditing(): void {
    this.editedId.set(null);
  }
}
