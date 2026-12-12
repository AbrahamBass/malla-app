import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { PaymentOption } from './payment-options';

@Component({
  selector: 'app-payment-method-picker',
  imports: [NzIconModule],
  templateUrl: './payment-method-picker.html',
  styleUrl: './payment-method-picker.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentMethodPicker<T extends string> {
  readonly options = input.required<readonly PaymentOption<T>[]>();
  readonly label = input('Método de pago');
  readonly value = model.required<T>();
}
