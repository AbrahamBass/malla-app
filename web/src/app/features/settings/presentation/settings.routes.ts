import { Routes } from '@angular/router';
import { AgentWebhookState } from '../application/agent-webhook-state';
import { AgentWebhookRepository } from '../domain/agent-webhook-repository';
import { AgentWebhookHttpRepository } from '../infrastructure/agent-webhook-http-repository';
import { CourtsState } from '../application/courts-state';
import { EmployeesState } from '../application/employees-state';
import { GetGatewayStatus } from '../application/get-gateway-status';
import { SaveGateway } from '../application/save-gateway';
import { PaymentGatewayRepository } from '../domain/payment-gateway-repository';
import { PaymentGatewayHttpRepository } from '../infrastructure/payment-gateway-http-repository';
import { GetAgentTokenPrefix } from '../application/get-agent-token-prefix';
import { PaymentPoliciesState } from '../application/payment-policies-state';
import { RegenerateAgentToken } from '../application/regenerate-agent-token';
import { UpdateProfile } from '../application/update-profile';
import { AgentTokenRepository } from '../domain/agent-token-repository';
import { CourtRepository } from '../domain/court-repository';
import { EmployeeRepository } from '../domain/employee-repository';
import { PaymentPolicyRepository } from '../domain/payment-policy-repository';
import { ProfileRepository } from '../domain/profile-repository';
import { AgentTokenHttpRepository } from '../infrastructure/agent-token-http-repository';
import { CatalogHttp } from '../infrastructure/catalog-http';
import { CourtHttpRepository } from '../infrastructure/court-http-repository';
import { EmployeeHttpRepository } from '../infrastructure/employee-http-repository';
import { PaymentPolicyHttpRepository } from '../infrastructure/payment-policy-http-repository';
import { ProfileHttpRepository } from '../infrastructure/profile-http-repository';
import { PublicProfileState } from '../application/public-profile-state';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { PublicProfileHttpRepository } from '../infrastructure/public-profile-http-repository';
import { SettingsPage } from './settings-page/settings-page';

export const settingsRoutes: Routes = [
  {
    path: '',
    component: SettingsPage,
    providers: [
      CatalogHttp,
      GetGatewayStatus,
      SaveGateway,
      { provide: PaymentGatewayRepository, useClass: PaymentGatewayHttpRepository },
      CourtsState,
      EmployeesState,
      PaymentPoliciesState,
      UpdateProfile,
      GetAgentTokenPrefix,
      RegenerateAgentToken,
      { provide: CourtRepository, useClass: CourtHttpRepository },
      { provide: PaymentPolicyRepository, useClass: PaymentPolicyHttpRepository },
      { provide: EmployeeRepository, useClass: EmployeeHttpRepository },
      { provide: ProfileRepository, useClass: ProfileHttpRepository },
      { provide: AgentTokenRepository, useClass: AgentTokenHttpRepository },
      AgentWebhookState,
      { provide: AgentWebhookRepository, useClass: AgentWebhookHttpRepository },
      PublicProfileState,
      { provide: PublicProfileRepository, useClass: PublicProfileHttpRepository },
    ],
  },
];
