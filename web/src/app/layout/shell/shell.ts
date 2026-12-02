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
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { Viewport } from '../viewport';

@Component({
  selector: 'app-shell',
  imports: [NzLayoutModule, RouterOutlet, Header, Sidebar],
  templateUrl: './shell.html',
  styleUrl: './shell.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly viewport = inject(Viewport);

  protected readonly isCompact = this.viewport.isCompact;
  protected readonly menuOpen = linkedSignal(() => !this.viewport.isCompact());

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.closeMenuWhenCompact());
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  private closeMenuWhenCompact(): void {
    if (this.isCompact()) {
      this.closeMenu();
    }
  }
}
