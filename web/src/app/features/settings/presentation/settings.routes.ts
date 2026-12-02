import { Routes } from '@angular/router';
import { GetAgentTokenPrefix } from '../application/get-agent-token-prefix';
import { RegenerateAgentToken } from '../application/regenerate-agent-token';
import { AgentTokenRepository } from '../domain/agent-token-repository';
import { AgentTokenHttpRepository } from '../infrastructure/agent-token-http-repository';
import { SettingsPage } from './settings-page/settings-page';

export const settingsRoutes: Routes = [
  {
    path: '',
    component: SettingsPage,
    providers: [
      GetAgentTokenPrefix,
      RegenerateAgentToken,
      { provide: AgentTokenRepository, useClass: AgentTokenHttpRepository },
    ],
  },
];
