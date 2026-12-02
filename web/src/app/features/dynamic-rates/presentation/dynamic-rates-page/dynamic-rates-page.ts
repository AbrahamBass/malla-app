import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { WEEKDAYS } from '../../../../shared/domain/weekday';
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
  protected readonly weekdays = WEEKDAYS;
}
