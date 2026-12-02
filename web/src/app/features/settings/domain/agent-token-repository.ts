import { AgentToken } from './agent-token';

export abstract class AgentTokenRepository {
  abstract findPrefix(): Promise<string | null>;
  abstract regenerate(): Promise<AgentToken>;
}
