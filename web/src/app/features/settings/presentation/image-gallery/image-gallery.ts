import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { PublicProfileState } from '../../application/public-profile-state';
import { ALLOWED_IMAGE_TYPES } from '../../domain/find-image-rejection';
import { ImageOwner, maxImagesOf, ownerKey } from '../../domain/image-owner';
import { ImageDirection } from '../../domain/move-image';
import { ProfileImage } from '../../domain/public-profile';

@Component({
  selector: 'app-image-gallery',
  imports: [NzButtonModule, NzIconModule, NzTagModule],
  templateUrl: './image-gallery.html',
  styleUrl: './image-gallery.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageGallery {
  protected readonly state = inject(PublicProfileState);
  private readonly confirmDialog = inject(ConfirmDialog);

  readonly owner = input.required<ImageOwner>();
  readonly title = input.required<string>();

  protected readonly acceptedTypes = ALLOWED_IMAGE_TYPES.join(',');
  protected readonly images = computed(() => this.state.imagesOf(this.owner()));
  protected readonly maxImages = computed(() => maxImagesOf(this.owner()));
  protected readonly isFull = computed(() => this.images().length >= this.maxImages());
  protected readonly progress = computed(() => this.state.uploadProgress(this.owner()));
  protected readonly failure = computed(() => {
    const failure = this.state.imageFailure();
    return failure?.ownerKey === ownerKey(this.owner()) ? describeFailure(failure.code) : null;
  });

  protected select(picker: HTMLInputElement): void {
    const files = Array.from(picker.files ?? []);
    picker.value = '';
    if (files.length > 0) {
      void this.state.uploadImages(this.owner(), files);
    }
  }

  protected move(image: ProfileImage, direction: ImageDirection): Promise<boolean> {
    return this.state.moveImage(this.owner(), image.id, direction);
  }

  protected async remove(image: ProfileImage): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Eliminar esta foto?',
      message: 'La foto dejará de mostrarse en la web.',
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });
    if (isConfirmed) {
      await this.state.removeImage(this.owner(), image.id);
    }
  }
}
