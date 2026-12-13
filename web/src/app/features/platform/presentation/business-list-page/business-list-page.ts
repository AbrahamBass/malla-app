import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { BusinessesState } from '../../application/businesses-state';
import { toBusinessRow } from '../business-row';
import { CredentialsDialog } from '../credentials-dialog/credentials-dialog';
import { NewBusinessDialog } from '../new-business-dialog/new-business-dialog';
import { QUICK_FILTERS } from '../platform-labels';

@Component({
  selector: 'app-business-list-page',
  imports: [
    FormsModule,
    RouterLink,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzIconModule,
    NzInputModule,
    NzRadioModule,
    NzSkeletonModule,
    NzTableModule,
    NzTagModule,
    NewBusinessDialog,
    CredentialsDialog,
  ],
  templateUrl: './business-list-page.html',
  styleUrl: './business-list-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BusinessListPage {
  protected readonly state = inject(BusinessesState);
  private readonly router = inject(Router);

  protected readonly quickFilters = QUICK_FILTERS;
  protected readonly isCreating = signal(false);
  protected readonly rows = computed(() => this.state.filtered().map(toBusinessRow));

  constructor() {
    void this.state.load();
  }

  protected open(id: string): void {
    void this.router.navigate(['/platform', id]);
  }
}
