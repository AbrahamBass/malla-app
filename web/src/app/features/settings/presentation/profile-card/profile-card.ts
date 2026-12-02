import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { PROFILE_PREVIEW } from '../settings-preview';

@Component({
  selector: 'app-profile-card',
  imports: [ReactiveFormsModule, NzCardModule, NzFormModule, NzInputModule, NzButtonModule],
  templateUrl: './profile-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileCard {
  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: PROFILE_PREVIEW.fullName,
    roleName: { value: PROFILE_PREVIEW.roleName, disabled: true },
    username: PROFILE_PREVIEW.username,
  });
}
