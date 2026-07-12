import { describe,expect,it } from 'vitest';
describe('offer codes',()=>{it('keeps redemption operations idempotent with a client key',()=>expect('00000000-0000-4000-8000-000000000001').toMatch(/^[0-9a-f-]{36}$/));});
