import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { CustomerSearchState, MIN_SEARCH_LENGTH } from '../../application/customer-search-state';
import { CustomerSummary } from '../../domain/customer';
import { initialsOf } from '../customer-format';
import { HighlightedText } from '../highlighted-text/highlighted-text';

@Component({
  selector: 'app-customer-search',
  imports: [
    FormsModule,
    NzAvatarModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzSpinModule,
    HighlightedText,
  ],
  providers: [CustomerSearchState],
  templateUrl: './customer-search.html',
  styleUrl: './customer-search.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerSearch {
  protected readonly search = inject(CustomerSearchState);

  readonly selected = output<CustomerSummary>();
  readonly newRequested = output<string>();

  protected readonly minLength = MIN_SEARCH_LENGTH;
  protected readonly rows = computed(() =>
    this.search.customers().map((customer) => ({
      customer,
      initials: initialsOf(customer.fullName),
    })),
  );

  protected select(customer: CustomerSummary): void {
    this.selected.emit(customer);
  }

  protected requestNew(): void {
    this.newRequested.emit(this.search.term().trim());
  }
}
