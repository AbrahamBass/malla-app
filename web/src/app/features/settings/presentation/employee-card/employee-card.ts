import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { EMPLOYEE_ROLES } from '../settings-options';
import { EMPLOYEE_ROWS } from '../settings-preview';

@Component({
  selector: 'app-employee-card',
  imports: [
    ReactiveFormsModule,
    NzCardModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzButtonModule,
    NzIconModule,
    NzDividerModule,
    NzTableModule,
  ],
  templateUrl: './employee-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeCard {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly roles = EMPLOYEE_ROLES;
  protected readonly rows = EMPLOYEE_ROWS;
  protected readonly form = this.formBuilder.group({
    fullName: '',
    username: '',
    roleName: this.formBuilder.control<string | null>(null),
  });
}
