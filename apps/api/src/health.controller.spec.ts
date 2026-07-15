import { describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const database = { $queryRaw: async () => [{ '?column?': 1 }] };
  const queue = { health: async () => ({ redis: 'up', queue: 'up', counts: { waiting: 0 } }) };
  const metrics = { render: () => '' };
  const controller = new HealthController(database as never, queue as never, metrics as never);
  it('reports liveness', () => expect(controller.live()).toMatchObject({ status: 'ok', service: 'ridesads-api' }));
  it('checks database and queue readiness', async () => expect(await controller.ready()).toEqual({ status: 'ok', checks: { api: 'up', database: 'up', redis: 'up', queue: 'up', counts: { waiting: 0 } } }));
  it('fails readiness when the database is unavailable', async () => {
    const unavailable = new HealthController({ $queryRaw: async () => { throw new Error('offline'); } } as never, queue as never, metrics as never);
    await expect(unavailable.ready()).rejects.toThrow(/Service Unavailable/);
  });
});
