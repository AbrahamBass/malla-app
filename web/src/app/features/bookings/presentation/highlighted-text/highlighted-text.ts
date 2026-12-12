import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { highlightParts } from '../customer-format';

@Component({
  selector: 'app-highlighted-text',
  templateUrl: './highlighted-text.html',
  styleUrl: './highlighted-text.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HighlightedText {
  readonly text = input.required<string>();
  readonly term = input.required<string>();

  protected readonly parts = computed(() => highlightParts(this.text(), this.term()));
}
