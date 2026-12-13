import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SUPPORT_WHATSAPP_NUMBER, toWhatsappUrl } from '../../../../core/support-contact';

@Component({
  selector: 'app-support-contact',
  templateUrl: './support-contact.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportContact {
  readonly whatsappNumber = input(SUPPORT_WHATSAPP_NUMBER);

  protected readonly link = computed(() => toWhatsappUrl(this.whatsappNumber()));
}
