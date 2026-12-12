import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { formatPrice } from '../../../../shared/ui/format-price';
import { BookingPayment } from '../../domain/booking-payment';
import { copyText } from '../../../../shared/ui/copy-text';

export type QrSize = 'compact' | 'large';
type CopyState = 'idle' | 'copied' | 'failed';

const COPY_LABELS: Readonly<Record<CopyState, string>> = {
  idle: 'Copiar',
  copied: 'Copiado',
  failed: 'No se pudo copiar',
};

@Component({
  selector: 'app-payment-qr',
  imports: [NzButtonModule, NzIconModule, NzTooltipModule],
  templateUrl: './payment-qr.html',
  styleUrl: './payment-qr.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentQr {
  readonly payment = input.required<BookingPayment>();
  readonly size = input<QrSize>('compact');

  private readonly copyState = signal<CopyState>('idle');

  protected readonly amount = computed(() => formatPrice(this.payment().amount));
  protected readonly isLarge = computed(() => this.size() === 'large');
  protected readonly copyLabel = computed(() => COPY_LABELS[this.copyState()]);

  protected async copy(key: string): Promise<void> {
    try {
      await copyText(key);
      this.copyState.set('copied');
    } catch {
      this.copyState.set('failed');
    }
  }
}
