import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzTableModule } from 'ng-zorro-antd/table';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { CourtsState } from '../../application/courts-state';
import { PaymentPoliciesState } from '../../application/payment-policies-state';
import { COURT_CATEGORIES } from '../settings-options';

@Component({
  selector: 'app-court-card',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    NzButtonModule,
    NzCardModule,
    NzDividerModule,
    NzFormModule,
    NzIconModule,
    NzInputModule,
    NzPopconfirmModule,
    NzTableModule,
    NzInputNumberModule,
    NzSelectModule,
  ],
  templateUrl: './court-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourtCard {
  protected readonly state = inject(CourtsState);
  private readonly policyState = inject(PaymentPoliciesState);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly categories = COURT_CATEGORIES;
  protected readonly policies = this.policyState.items;
  protected readonly rows = computed(() => {
    const names = new Map(this.policies().map((policy) => [policy.id, policy.name]));
    return this.state
      .items()
      .map((court) => ({ ...court, policyName: names.get(court.paymentPolicyId ?? '') ?? '—' }));
  });
  protected readonly form = this.formBuilder.group({
    name: ['', Validators.required],
    pricePerHour: this.formBuilder.control<number | null>(null, Validators.required),
    category: this.formBuilder.control<string | null>(null, Validators.required),
    paymentPolicyId: this.formBuilder.control<string | null>(null),
  });
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load();
    void this.policyState.load();
  }

  protected async create(): Promise<void> {
    const { name, pricePerHour, category, paymentPolicyId } = this.form.getRawValue();
    if (this.form.invalid || pricePerHour === null || category === null) {
      return;
    }
    const court = { name: name.trim(), pricePerHour, category, paymentPolicyId };
    if (await this.state.add(court)) {
      this.form.reset();
    }
  }

  protected remove(id: string): void {
    void this.state.remove(id);
  }
}
