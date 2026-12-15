import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { InstructorsState } from '../../application/instructors-state';
import {
  Instructor,
  InstructorDraft,
  MAX_BIO_LENGTH,
  MAX_CATEGORY_LENGTH,
  MAX_NAME_LENGTH,
} from '../../domain/instructor';
import { findDraftIssue } from '../../domain/instructor-draft';
import { InstructorFailure } from '../instructor-failure/instructor-failure';

@Component({
  selector: 'app-instructor-data-section',
  imports: [
    FormsModule,
    NzButtonModule,
    NzFormModule,
    NzInputModule,
    NzSwitchModule,
    InstructorFailure,
  ],
  templateUrl: './instructor-data-section.html',
  styleUrl: './instructor-data-section.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorDataSection {
  readonly instructor = input.required<Instructor>();

  protected readonly state = inject(InstructorsState);

  protected readonly maxName = MAX_NAME_LENGTH;
  protected readonly maxCategory = MAX_CATEGORY_LENGTH;
  protected readonly maxBio = MAX_BIO_LENGTH;
  private readonly savedName = computed(() => this.instructor().name);
  private readonly savedBio = computed(() => this.instructor().bio);
  private readonly savedCategory = computed(() => this.instructor().category);
  protected readonly name = linkedSignal(() => this.savedName());
  protected readonly bio = linkedSignal(() => this.savedBio());
  protected readonly category = linkedSignal(() => this.savedCategory());
  protected readonly isSaving = computed(() => this.state.savingSection() === 'data');
  protected readonly draft = computed<InstructorDraft>(() => ({
    name: this.name(),
    bio: this.bio(),
    category: this.category(),
    isActive: this.instructor().isActive,
  }));
  protected readonly canSave = computed(
    () => findDraftIssue(this.draft()) === null && !this.isSaving(),
  );

  protected async save(): Promise<void> {
    if (this.canSave()) {
      await this.state.update(this.instructor().id, this.draft());
    }
  }

  protected async toggleActive(): Promise<void> {
    if (this.isSaving()) {
      return;
    }
    const { id, name, bio, category, isActive } = this.instructor();
    await this.state.update(id, { name, bio, category, isActive: !isActive });
  }
}
