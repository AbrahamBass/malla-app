import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzTableModule } from 'ng-zorro-antd/table';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { StaffRole } from '../../../../core/session/user-session';
import { EmployeesState } from '../../application/employees-state';
import { EMPLOYEE_ROLES, ROLE_LABELS, USERNAME_PATTERN } from '../settings-options';

const MIN_PASSWORD_LENGTH = 8;

@Component({
  selector: 'app-employee-card',
  imports: [
    ReactiveFormsModule,
    NzButtonModule,
    NzCardModule,
    NzSkeletonModule,
    NzDividerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzTableModule,
    NzSelectModule,
  ],
  templateUrl: './employee-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeCard {
  protected readonly state = inject(EmployeesState);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly confirmDialog = inject(ConfirmDialog);

  protected readonly roles = EMPLOYEE_ROLES;
  protected readonly rows = computed(() =>
    this.state.items().map((employee) => ({ ...employee, roleName: ROLE_LABELS[employee.role] })),
  );
  protected readonly form = this.formBuilder.group({
    fullName: ['', Validators.required],
    username: ['', [Validators.required, Validators.pattern(USERNAME_PATTERN)]],
    password: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
    role: this.formBuilder.control<StaffRole | null>(null, Validators.required),
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load();
  }

  protected async create(): Promise<void> {
    const { role, ...fields } = this.form.getRawValue();
    if (this.form.invalid || role === null) {
      return;
    }
    if (await this.state.add({ ...fields, role })) {
      this.form.reset();
    }
  }

  protected async remove(row: { id: string; fullName: string }): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: `¿Eliminar al empleado ${row.fullName}?`,
      message: 'Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
    });
    if (isConfirmed) {
      void this.state.remove(row.id);
    }
  }
}
