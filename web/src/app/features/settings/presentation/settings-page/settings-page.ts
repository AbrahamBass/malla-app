import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { AgentTokenCard } from '../agent-token-card/agent-token-card';
import { AgentWebhookCard } from '../agent-webhook-card/agent-webhook-card';
import { PaymentGatewayCard } from '../payment-gateway-card/payment-gateway-card';
import { CourtCard } from '../court-card/court-card';
import { EmployeeCard } from '../employee-card/employee-card';
import { PaymentPolicyCard } from '../payment-policy-card/payment-policy-card';
import { ProfileCard } from '../profile-card/profile-card';
import { PublicProfileCard } from '../public-profile-card/public-profile-card';

@Component({
  selector: 'app-settings-page',
  imports: [
    NzGridModule,
    ProfileCard,
    PaymentPolicyCard,
    CourtCard,
    EmployeeCard,
    AgentTokenCard,
    AgentWebhookCard,
    PaymentGatewayCard,
    PublicProfileCard,
  ],
  templateUrl: './settings-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {}
