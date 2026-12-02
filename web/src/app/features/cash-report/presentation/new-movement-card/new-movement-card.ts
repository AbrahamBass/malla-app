import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { isFutureDate, toIsoDate } from '../../../../shared/domain/iso-date';
import { CashReportState } from '../../application/cash-report-state';
import {
  isCategoryAllowed,
  MANUAL_CATEGORIES_BY_TYPE,
  MovementCategory,
} from '../../domain/movement-category';
import { isValidAmount, isValidConcept, MAX_CONCEPT_LENGTH } from '../../domain/movement-rules';
import { MOVEMENT_TYPES, MovementType } from '../../domain/movement-type';
import { PAYMENT_METHODS, PaymentMethod } from '../../domain/payment-method';
import { CATEGORY_LABELS, METHOD_LABELS, TYPE_LABELS } from '../cash-labels';

const PRICE_STEP = 1000;

@Component({
  selector: 'app-new-movement-card',
  imports: [
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzDatePickerModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzRadioModule,
    NzSelectModule,
  ],
  templateUrl: './new-movement-card.html',
  styleUrl: './new-movement-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewMovementCard {
  private readonly state = inject(CashReportState);

  protected readonly types = MOVEMENT_TYPES;
  protected readonly methods = PAYMENT_METHODS;
  protected readonly typeLabels = TYPE_LABELS;
  protected readonly methodLabels = METHOD_LABELS;
  protected readonly categoryLabels = CATEGORY_LABELS;
  protected readonly maxConceptLength = MAX_CONCEPT_LENGTH;
  protected readonly priceStep = PRICE_STEP;
  protected readonly isFuture = (date: Date): boolean => isFutureDate(date);

  protected readonly date = signal<Date | null>(new Date());
  protected readonly type = signal<MovementType>('expense');
  protected readonly concept = signal('');
  protected readonly category = signal<MovementCategory | null>(null);
  protected readonly method = signal<PaymentMethod>('cash');
  protected readonly amount = signal<number | null>(null);

  protected readonly categories = computed(() => MANUAL_CATEGORIES_BY_TYPE[this.type()]);
  protected readonly canRegister = computed(() => {
    const category = this.category();
    return (
      this.date() !== null &&
      isValidConcept(this.concept()) &&
      isValidAmount(this.amount()) &&
      category !== null &&
      isCategoryAllowed(this.type(), category)
    );
  });

  protected setType(type: MovementType): void {
    this.type.set(type);
    const category = this.category();
    if (category !== null && !isCategoryAllowed(type, category)) {
      this.category.set(null);
    }
  }

  protected register(): void {
    const date = this.date();
    const category = this.category();
    if (!this.canRegister() || date === null || category === null) {
      return;
    }
    this.state.register({
      date: toIsoDate(date),
      concept: this.concept(),
      type: this.type(),
      category,
      method: this.method(),
      amount: this.amount(),
    });
    this.concept.set('');
    this.category.set(null);
    this.amount.set(null);
  }
}
