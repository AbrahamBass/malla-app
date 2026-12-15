import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzSkeletonModule } from 'ng-zorro-antd/skeleton';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTimelineModule } from 'ng-zorro-antd/timeline';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { BusinessDetailState } from '../../application/business-detail-state';
import { toDetailView } from '../business-detail-view';
import { ExtendTrialDialog } from '../extend-trial-dialog/extend-trial-dialog';
import { ManualPaymentDialog } from '../manual-payment-dialog/manual-payment-dialog';
import { describePlatformFailure } from '../platform-labels';

@Component({
  selector: 'app-business-detail-page',
  imports: [
    RouterLink,
    NzAlertModule,
    NzButtonModule,
    NzCardModule,
    NzGridModule,
    NzSkeletonModule,
    NzStatisticModule,
    NzTableModule,
    NzTagModule,
    NzTimelineModule,
    ExtendTrialDialog,
    ManualPaymentDialog,
  ],
  templateUrl: './business-detail-page.html',
  styleUrl: './business-detail-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BusinessDetailPage {
  protected readonly state = inject(BusinessDetailState);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmDialog = inject(ConfirmDialog);

  protected readonly isExtending = signal(false);
  protected readonly isRecordingPayment = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly business = computed(() => this.state.detail()?.business ?? null);
  protected readonly view = computed(() => {
    const detail = this.state.detail();
    return detail ? toDetailView(detail) : null;
  });

  constructor() {
    void this.load();
  }

  protected load(): Promise<void> {
    return this.state.load(this.route.snapshot.paramMap.get('id') ?? '');
  }

  protected async suspend(): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Suspender este negocio?',
      message: 'El negocio perderá el acceso de inmediato hasta que lo reactives.',
      confirmLabel: 'Suspender',
      tone: 'danger',
    });
    if (isConfirmed) {
      await this.change(() => this.state.suspend());
    }
  }

  protected async hideListing(): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Ocultar este centro de la web?',
      message: 'El centro dejará de aparecer en la web pública y no podrá volver a mostrarse solo.',
      confirmLabel: 'Ocultar',
      tone: 'danger',
    });
    if (isConfirmed) {
      await this.change(() => this.state.hideListing());
    }
  }

  protected async showListing(): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Mostrar este centro en la web?',
      message: 'El centro volverá a aparecer en la web pública si cumple los requisitos.',
      confirmLabel: 'Mostrar',
    });
    if (isConfirmed) {
      await this.change(() => this.state.showListing());
    }
  }

  protected async reactivate(): Promise<void> {
    const isConfirmed = await this.confirmDialog.confirm({
      title: '¿Reactivar este negocio?',
      message: 'El negocio volverá a tener acceso según su estado de pago.',
      confirmLabel: 'Reactivar',
    });
    if (isConfirmed) {
      await this.change(() => this.state.reactivate());
    }
  }

  private async change(action: () => Promise<boolean>): Promise<void> {
    this.failure.set(null);
    if (!(await action())) {
      this.failure.set(describePlatformFailure(this.state.failure() ?? 'UNKNOWN'));
    }
  }
}
