import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzTableModule } from 'ng-zorro-antd/table';
import { PAYMENT_POLICY_ROWS } from '../settings-preview';

@Component({
  selector: 'app-payment-policy-card',
  imports: [
    ReactiveFormsModule,
    NzCardModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzButtonModule,
    NzIconModule,
    NzDividerModule,
    NzTableModule,
  ],
  templateUrl: './payment-policy-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentPolicyCard {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly rows = PAYMENT_POLICY_ROWS;
  protected readonly form = this.formBuilder.group({
    name: '',
    percentage: this.formBuilder.control<number | null>(null),
  });
}
