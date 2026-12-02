import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { SIMULATED_USER } from './simulated-user';

@Component({
  selector: 'app-header',
  imports: [NzLayoutModule, NzButtonModule, NzIconModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  readonly menuOpen = model(true);
  protected readonly user = SIMULATED_USER;

  protected toggleMenu(): void {
    this.menuOpen.update((isOpen) => !isOpen);
  }
}
