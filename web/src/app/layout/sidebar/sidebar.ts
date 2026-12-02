import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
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

  protected readonly items = NAV_ITEMS;
}
