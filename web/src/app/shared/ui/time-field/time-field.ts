import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { TimeOfDay } from '../../domain/time-of-day';
import { dateToTime } from '../time-picker-value';
import { TimeToDatePipe } from '../time-to-date-pipe';

const TIME_FORMAT = 'HH:mm';
const MINUTE_STEP = 15;

@Component({
  selector: 'app-time-field',
  imports: [FormsModule, NzTimePickerModule, TimeToDatePipe],
  templateUrl: './time-field.html',
  styleUrl: './time-field.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeField {
  readonly value = model.required<TimeOfDay>();
  readonly label = input.required<string>();
  readonly isDisabled = input(false);
  readonly isInvalid = input(false);

  protected readonly format = TIME_FORMAT;
  protected readonly minuteStep = MINUTE_STEP;

  protected change(date: Date | null): void {
    if (date) {
      this.value.set(dateToTime(date));
    }
  }
}
