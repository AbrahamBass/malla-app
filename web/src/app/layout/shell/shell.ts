import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  linkedSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { filter } from 'rxjs';
import { Session } from '../../core/session/session';
import { SUBSCRIPTION_URL, SubscriptionNotice } from '../../core/subscription-notice';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { SubscriptionBanner } from '../subscription-banner/subscription-banner';
import { Viewport } from '../viewport';

@Component({
  selector: 'app-shell',
  imports: [NzLayoutModule, RouterOutlet, Header, Sidebar, SubscriptionBanner],
  templateUrl: './shell.html',
  styleUrl: './shell.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly viewport = inject(Viewport);
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly subscriptionNotice = inject(SubscriptionNotice);

  protected readonly isCompact = this.viewport.isCompact;
  protected readonly menuOpen = linkedSignal(() => !this.viewport.isCompact());

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.closeMenuWhenCompact());
    void this.watchSubscription();
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  private closeMenuWhenCompact(): void {
    if (this.isCompact()) {
      this.closeMenu();
    }
  }

  private async watchSubscription(): Promise<void> {
    if (this.session.user() === null || this.session.isPlatform()) {
      return;
    }
    await this.subscriptionNotice.refresh();
    if (this.subscriptionNotice.isBlocked() && !this.router.url.startsWith(SUBSCRIPTION_URL)) {
      await this.router.navigateByUrl(SUBSCRIPTION_URL);
    }
  }
}
