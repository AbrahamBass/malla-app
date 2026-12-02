import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { WEEKDAYS } from '../../../../shared/domain/weekday';
import { describeFailure } from '../../../../shared/ui/change-failure-messages';
import { DynamicRatesState } from '../../application/dynamic-rates-state';
import { DayRatesCard } from '../day-rates-card/day-rates-card';
import { NewRateCard } from '../new-rate-card/new-rate-card';
import { SpecificDatesCard } from '../specific-dates-card/specific-dates-card';

@Component({
  selector: 'app-dynamic-rates-page',
  imports: [NzGridModule, NewRateCard, DayRatesCard, SpecificDatesCard],
  templateUrl: './dynamic-rates-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicRatesPage {
  private readonly state = inject(DynamicRatesState);

  protected readonly weekdays = WEEKDAYS;
  protected readonly failure = computed(() => {
    const code = this.state.failure();
    return code ? describeFailure(code) : null;
  });

  constructor() {
    void this.state.load();
  }
}
