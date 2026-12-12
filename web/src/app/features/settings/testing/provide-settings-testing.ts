import { EnvironmentProviders, Provider } from '@angular/core';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { provideConfirmDialogTesting } from '../../../shared/ui/confirm-dialog/provide-confirm-dialog-testing';
import { CourtsState } from '../application/courts-state';
import { EmployeesState } from '../application/employees-state';
import { GetAgentTokenPrefix } from '../application/get-agent-token-prefix';
import { PaymentPoliciesState } from '../application/payment-policies-state';
import { RegenerateAgentToken } from '../application/regenerate-agent-token';
import { UpdateProfile } from '../application/update-profile';
import { AgentTokenRepository } from '../domain/agent-token-repository';
import { NewCourt } from '../domain/court';
import { CourtRepository } from '../domain/court-repository';
import { NewEmployee } from '../domain/employee';
import { EmployeeRepository } from '../domain/employee-repository';
import { NewPaymentPolicy } from '../domain/payment-policy';
import { PaymentPolicyRepository } from '../domain/payment-policy-repository';
import { ProfileRepository } from '../domain/profile-repository';
import { GetGatewayStatus } from '../application/get-gateway-status';
import { SaveGateway } from '../application/save-gateway';
import { PaymentGatewayRepository } from '../domain/payment-gateway-repository';
import { FakePaymentGatewayRepository } from './fake-payment-gateway-repository';
import { AgentWebhookState } from '../application/agent-webhook-state';
import { AgentWebhookRepository } from '../domain/agent-webhook-repository';
import { FakeAgentTokenRepository } from './fake-agent-token-repository';
import { FakeAgentWebhookRepository } from './fake-agent-webhook-repository';
import { FakeCatalogRepository } from './fake-catalog-repository';
import { FakeProfileRepository } from './fake-profile-repository';
import { PublicProfileState } from '../application/public-profile-state';
import { PublicProfileRepository } from '../domain/public-profile-repository';
import { FakePublicProfileRepository } from './fake-public-profile-repository';

export function createSettingsFakes() {
  return {
    courts: new FakeCatalogRepository<NewCourt>([
      {
        id: 'c1',
        name: 'Cancha 1',
        category: 'Fútbol',
        pricePerHour: 80000,
        paymentPolicyId: 'p1',
      },
    ]),
    policies: new FakeCatalogRepository<NewPaymentPolicy>([
      { id: 'p1', name: 'Anticipo', percentage: 50 },
    ]),
    employees: new FakeCatalogRepository<NewEmployee>([
      { id: 'e1', fullName: 'Laura Gómez', username: 'lgomez', password: '', role: 'receptionist' },
    ]),
    profile: new FakeProfileRepository(),
    agentWebhook: new FakeAgentWebhookRepository(),
    publicProfile: new FakePublicProfileRepository(),
  };
}

export function provideSettingsTesting(
  fakes = createSettingsFakes(),
): (Provider | EnvironmentProviders)[] {
  return [
    provideNzIconsTesting(),
    ...provideConfirmDialogTesting(),
    CourtsState,
    GetGatewayStatus,
    SaveGateway,
    { provide: PaymentGatewayRepository, useClass: FakePaymentGatewayRepository },
    EmployeesState,
    PaymentPoliciesState,
    UpdateProfile,
    GetAgentTokenPrefix,
    RegenerateAgentToken,
    { provide: CourtRepository, useValue: fakes.courts },
    { provide: PaymentPolicyRepository, useValue: fakes.policies },
    { provide: EmployeeRepository, useValue: fakes.employees },
    { provide: ProfileRepository, useValue: fakes.profile },
    { provide: AgentTokenRepository, useClass: FakeAgentTokenRepository },
    AgentWebhookState,
    { provide: AgentWebhookRepository, useValue: fakes.agentWebhook },
    PublicProfileState,
    { provide: PublicProfileRepository, useValue: fakes.publicProfile },
  ];
}
