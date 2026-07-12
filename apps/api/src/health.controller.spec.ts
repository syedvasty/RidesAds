import { describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const database = { $queryRaw: async () => [{ '?column?': 1 }] };
  const controller = new HealthController(database as never);
  it('reports liveness', () => expect(controller.live()).toEqual({ status: 'ok', service: 'ridesads-api' }));
  it('checks database readiness', async () => expect(await controller.ready()).toEqual({ status: 'ok', checks: { api: 'up', database: 'up' } }));
  it('fails readiness when the database is unavailable', async () => {
    const unavailable = new HealthController({ $queryRaw: async () => { throw new Error('offline'); } } as never);
    await expect(unavailable.ready()).rejects.toThrow(/Service Unavailable/);
  });
});
