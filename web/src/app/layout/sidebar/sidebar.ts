import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { Session } from '../../core/session/session';
import { NAV_ITEMS } from './nav-items';

@Component({
  selector: 'app-sidebar',
  imports: [NzMenuModule, NzIconModule, RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.sidebar-host--open]': 'isOpen()',
    '[class.sidebar-host--overlay]': 'isOverlay()',
  },
})
export class Sidebar {
  readonly isOpen = input.required<boolean>();
  readonly isOverlay = input(false);

  private readonly session = inject(Session);
  protected readonly items = computed(() => {
    const role = this.session.user()?.role;
    if (role === 'platform') {
      return NAV_ITEMS.filter((item) => item.platformOnly);
    }
    const businessItems = NAV_ITEMS.filter((item) => !item.platformOnly);
    return role === 'receptionist'
      ? businessItems.filter((item) => !item.adminOnly)
      : businessItems;
  });
}
