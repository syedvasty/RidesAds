import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const blueprint = parse(readFileSync(new URL('../render.yaml', import.meta.url), 'utf8'));
const expected = new Map([
  ['ridesads-keyvalue', 'keyvalue'], ['ridesads-api', 'web'], ['ridesads-worker', 'worker'],
  ['ridesads-retention', 'cron'],
  ['ridesads-advertiser', 'web'], ['ridesads-admin', 'web'],
]);

for (const [name, type] of expected) {
  const service = blueprint.services?.find(candidate => candidate.name === name);
  if (!service || service.type !== type) throw new Error(`Missing ${type} service: ${name}`);
  if (type === 'web' && !service.healthCheckPath) throw new Error(`${name} has no health check`);
  if (type !== 'keyvalue' && service.autoDeployTrigger !== 'checksPass') throw new Error(`${name} does not require passing checks`);
}
if (!blueprint.databases?.some(database => database.name === 'ridesads-postgres')) throw new Error('Missing PostgreSQL database');
if (!blueprint.services.find(service => service.name === 'ridesads-api')?.preDeployCommand?.includes('migrate')) throw new Error('API migration command missing');
if (!blueprint.services.find(service => service.name === 'ridesads-retention')?.startCommand?.includes('privacy:retention')) throw new Error('Privacy retention command missing');
if (!blueprint.services.find(service => service.name === 'ridesads-api')?.startCommand?.includes('@ridesads/api start')) throw new Error('API start command missing');
if (!blueprint.services.find(service => service.name === 'ridesads-worker')?.startCommand?.includes('@ridesads/api start:worker')) throw new Error('Worker start command missing');
console.log('render.yaml parsed and required production resources are present');
