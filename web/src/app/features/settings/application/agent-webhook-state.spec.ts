import { TestBed } from '@angular/core/testing';
import { AgentWebhookRepository } from '../domain/agent-webhook-repository';
import { FakeAgentWebhookRepository } from '../testing/fake-agent-webhook-repository';
import { AgentWebhookState } from './agent-webhook-state';

describe('AgentWebhookState', () => {
  let repository: FakeAgentWebhookRepository;
  let state: AgentWebhookState;

  function create(initialUrl: string | null): void {
    repository = new FakeAgentWebhookRepository(initialUrl);
    TestBed.configureTestingModule({
      providers: [AgentWebhookState, { provide: AgentWebhookRepository, useValue: repository }],
    });
    state = TestBed.inject(AgentWebhookState);
  }

  it('is not loading before the first load', () => {
    create(null);

    expect(state.isLoading()).toBe(false);
  });

  it('is loading until the status resolves', async () => {
    create('https://n8n.test/hook');

    const loading = state.load();

    expect(state.isLoading()).toBe(true);
    await loading;
    expect(state.isLoading()).toBe(false);
  });

  it('exposes the configured url once loaded', async () => {
    create('https://n8n.test/hook');

    await state.load();

    expect(state.url()).toBe('https://n8n.test/hook');
  });

  it('has no url when nothing is configured', async () => {
    create(null);

    await state.load();

    expect(state.url()).toBeNull();
  });

  it('keeps the secret returned when saving', async () => {
    create(null);

    const isSaved = await state.save('https://n8n.test/new');

    expect(isSaved).toBe(true);
    expect(state.url()).toBe('https://n8n.test/new');
    expect(state.secret()).toBe('whsec_test-secret');
  });

  it('does not show the loading state when it saves', async () => {
    create(null);

    const saving = state.save('https://n8n.test/new');

    expect(state.isLoading()).toBe(false);
    expect(state.isSaving()).toBe(true);
    await saving;
    expect(state.isSaving()).toBe(false);
  });

  it('reports the rejection code when the url is refused', async () => {
    create(null);
    repository.rejection = 'INVALID_WEBHOOK_URL';

    const isSaved = await state.save('nope');

    expect(isSaved).toBe(false);
    expect(state.failure()).toBe('INVALID_WEBHOOK_URL');
    expect(state.secret()).toBeNull();
  });

  it('reports an unknown failure when the API is down', async () => {
    create(null);
    repository.isDown = true;

    const isLoaded = await state.load();

    expect(isLoaded).toBe(false);
    expect(state.failure()).toBe('UNKNOWN');
  });

  it('clears the url and the secret when removed', async () => {
    create(null);
    await state.save('https://n8n.test/new');

    await state.remove();

    expect(state.url()).toBeNull();
    expect(state.secret()).toBeNull();
  });
});
