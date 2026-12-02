import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { RejectedChangeError } from '../../../../core/http/rejected-change-error';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { GetGatewayStatus } from '../../application/get-gateway-status';
import { SaveGateway } from '../../application/save-gateway';
import { GatewayWebhook } from '../../domain/payment-gateway';

@Component({
  selector: 'app-payment-gateway-card',
  imports: [ReactiveFormsModule, NzCardModule, NzFormModule, NzInputModule, NzButtonModule],
  templateUrl: './payment-gateway-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentGatewayCard {
  private readonly getStatus = inject(GetGatewayStatus);
  private readonly saveGateway = inject(SaveGateway);

  protected readonly webhook = signal<GatewayWebhook | null>(null);
  protected readonly failure = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  constructor() {
    void this.attempt(async () => {
      const status = await this.getStatus.execute();
      this.form.controls.email.setValue(status.email ?? '');
    });
  }

  protected save(): Promise<void> {
    if (this.form.invalid) {
      return Promise.resolve();
    }
    return this.attempt(async () => {
      this.webhook.set(await this.saveGateway.execute(this.form.getRawValue()));
      this.form.controls.password.reset();
    });
  }

  private async attempt(action: () => Promise<void>): Promise<void> {
    this.isSaving.set(true);
    this.failure.set(null);
    try {
      await action();
    } catch (error) {
      this.failure.set(describeFailure(error instanceof RejectedChangeError ? error.code : ''));
    }
    this.isSaving.set(false);
  }
}
