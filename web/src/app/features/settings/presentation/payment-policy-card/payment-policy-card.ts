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
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { PaymentPoliciesState } from '../../application/payment-policies-state';

@Component({
  selector: 'app-payment-policy-card',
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
    NzInputNumberModule,
  ],
  templateUrl: './payment-policy-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentPolicyCard {
  protected readonly state = inject(PaymentPoliciesState);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly confirmDialog = inject(ConfirmDialog);

  protected readonly rows = this.state.items;
  protected readonly form = this.formBuilder.group({
    name: ['', Validators.required],
    percentage: this.formBuilder.control<number | null>(null, Validators.required),
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load();
  }

  protected async create(): Promise<void> {
    const { name, percentage } = this.form.getRawValue();
    if (this.form.invalid || percentage === null) {
      return;
    }
    if (await this.state.add({ name: name.trim(), percentage })) {
      this.form.reset();
    }
  }

  protected async remove(row: { id: string; name: string }): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: `¿Eliminar la política de pago ${row.name}?`,
      message: 'Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
    });
    if (isConfirmed) {
      void this.state.remove(row.id);
    }
  }
}
