import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { fromIsoDate, IsoDate } from '../../../../shared/domain/iso-date';

@Component({
  selector: 'app-date-card',
  imports: [DatePipe],
  templateUrl: './date-card.html',
  styleUrl: './date-card.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateCard {
  readonly date = input.required<IsoDate>();
  readonly times = input.required<string>();

  protected readonly day = computed(() => fromIsoDate(this.date()));
}
