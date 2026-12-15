import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor } from '../../domain/instructor';
import { ALLOWED_PHOTO_TYPES } from '../../domain/photo-rules';
import { InstructorFailure } from '../instructor-failure/instructor-failure';

@Component({
  selector: 'app-instructor-photo-section',
  imports: [NzButtonModule, NzIconModule, InstructorFailure],
  templateUrl: './instructor-photo-section.html',
  styleUrl: './instructor-photo-section.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorPhotoSection {
  readonly instructor = input.required<Instructor>();

  protected readonly state = inject(InstructorsState);

  protected readonly acceptedTypes = ALLOWED_PHOTO_TYPES.join(',');
  protected readonly isUploading = computed(() => this.state.savingSection() === 'photo');
  protected readonly actionLabel = computed(() =>
    this.instructor().photo === null ? 'Subir foto' : 'Reemplazar foto',
  );

  protected select(picker: HTMLInputElement): void {
    const file = picker.files?.[0] ?? null;
    picker.value = '';
    if (file !== null) {
      void this.state.uploadPhoto(this.instructor().id, file);
    }
  }
}
