import { ChangeDetectionStrategy, Component, inject, model } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { Session } from '../../core/session/session';

@Component({
  selector: 'app-header',
  imports: [NzLayoutModule, NzButtonModule, NzIconModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  readonly menuOpen = model(true);
  private readonly session = inject(Session);
  protected readonly user = this.session.user;

  protected signOut(): void {
    this.session.end();
  }

  protected toggleMenu(): void {
    this.menuOpen.update((isOpen) => !isOpen);
  }
}
