import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { COURT_CATEGORIES } from '../settings-options';
import { COURT_ROWS, PAYMENT_POLICY_ROWS } from '../settings-preview';

@Component({
  selector: 'app-court-card',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    NzCardModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    NzButtonModule,
    NzIconModule,
    NzDividerModule,
    NzTableModule,
  ],
  templateUrl: './court-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourtCard {
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly categories = COURT_CATEGORIES;
  protected readonly policies = PAYMENT_POLICY_ROWS;
  protected readonly rows = COURT_ROWS;
  protected readonly form = this.formBuilder.group({
    name: '',
    hourlyPrice: this.formBuilder.control<number | null>(null),
    category: this.formBuilder.control<string | null>(null),
    policyName: this.formBuilder.control<string | null>(null),
  });
}
