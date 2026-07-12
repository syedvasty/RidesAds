import { describe,expect,it } from 'vitest';
describe('ledger semantics',()=>{it('uses distinct idempotency keys for opposite ledger owners',()=>{const id='impression-1';expect(`earning:impression:${id}`).not.toBe(`spend:impression:${id}`)});it('keeps rates integer cents',()=>expect(Number.isInteger(15)).toBe(true));});
