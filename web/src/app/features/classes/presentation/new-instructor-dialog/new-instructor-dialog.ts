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
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { InstructorsState } from '../../application/instructors-state';
import {
  InstructorDraft,
  MAX_BIO_LENGTH,
  MAX_CATEGORY_LENGTH,
  MAX_NAME_LENGTH,
} from '../../domain/instructor';
import { findDraftIssue } from '../../domain/instructor-draft';
import { InstructorFailure } from '../instructor-failure/instructor-failure';

@Component({
  selector: 'app-new-instructor-dialog',
  imports: [FormsModule, NzFormModule, NzInputModule, NzModalModule, InstructorFailure],
  templateUrl: './new-instructor-dialog.html',
  styleUrl: './new-instructor-dialog.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewInstructorDialog {
  readonly isOpen = model(false);

  protected readonly state = inject(InstructorsState);

  protected readonly maxName = MAX_NAME_LENGTH;
  protected readonly maxCategory = MAX_CATEGORY_LENGTH;
  protected readonly maxBio = MAX_BIO_LENGTH;
  protected readonly name = signal('');
  protected readonly bio = signal('');
  protected readonly category = signal('');
  protected readonly isSaving = computed(() => this.state.savingSection() === 'create');
  protected readonly draft = computed<InstructorDraft>(() => ({
    name: this.name(),
    bio: this.bio(),
    category: this.category(),
    isActive: false,
  }));
  protected readonly canSubmit = computed(
    () => findDraftIssue(this.draft()) === null && !this.isSaving(),
  );

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        untracked(() => this.reset());
      }
    });
  }

  protected async submit(): Promise<void> {
    if (!this.canSubmit()) {
      return;
    }
    if (await this.state.create(this.draft())) {
      this.isOpen.set(false);
    }
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  private reset(): void {
    this.name.set('');
    this.bio.set('');
    this.category.set('');
    this.state.clearFailure();
  }
}
