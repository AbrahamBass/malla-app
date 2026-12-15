import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { Instructor } from '../../domain/instructor';
import { pendingRequirements } from '../../domain/instructor-readiness';
import { summarizeOffers } from '../instructor-format';

@Component({
  selector: 'app-instructor-card',
  imports: [NzButtonModule, NzCardModule, NzIconModule, NzTagModule],
  templateUrl: './instructor-card.html',
  styleUrl: './instructor-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorCard {
  readonly instructor = input.required<Instructor>();
  readonly edited = output<Instructor>();

  protected readonly offers = computed(() => summarizeOffers(this.instructor()));
  protected readonly pending = computed(() => pendingRequirements(this.instructor()));
}
