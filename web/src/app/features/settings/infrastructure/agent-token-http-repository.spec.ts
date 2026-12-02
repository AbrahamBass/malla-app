import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AgentTokenHttpRepository } from './agent-token-http-repository';

describe('AgentTokenHttpRepository', () => {
  let repository: AgentTokenHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AgentTokenHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(AgentTokenHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('reads the prefix of the current token', async () => {
    const prefix = repository.findPrefix();

    server.expectOne({ method: 'GET', url: '/api/agent-token' }).flush({ prefix: 'spk_abc' });

    expect(await prefix).toBe('spk_abc');
  });

  it('asks the API for a new token', async () => {
    const created = repository.regenerate();

    server
      .expectOne({ method: 'POST', url: '/api/agent-token' })
      .flush({ token: 'spk_new', prefix: 'spk_new' });

    expect((await created).token).toBe('spk_new');
  });
});
