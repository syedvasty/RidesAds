import { describe, expect, it } from 'vitest';
import { MetricsService } from './metrics.service';
describe('MetricsService',()=>{it('normalizes identifiers and records request totals',()=>{const metrics=new MetricsService();metrics.observe('GET','/api/v1/users/70000000-0000-4000-8000-000000000001',200,12);const output=metrics.render({failed:2});expect(output).toContain('/api/v1/users/:id');expect(output).toContain('ridesads_queue_jobs{state="failed"} 2')})});
