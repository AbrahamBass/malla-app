import { apiUrl, fixtureDelayMs, fixtureFallback } from './config';
import { createPublicApi } from './api';

/** Shared client for pages and islands. Fixtures when PUBLIC_FIXTURE_FALLBACK=true, the real API otherwise. */
export const publicApi = createPublicApi({ baseUrl: apiUrl, useFixtures: fixtureFallback, fixtureDelayMs });
