import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe,expect,it } from 'vitest';

describe('production application surface',()=>{it('does not expose the demo module through the runtime application',()=>{const source=readFileSync(resolve(process.cwd(),'src/app.module.ts'),'utf8');expect(source).not.toMatch(/import\s+\{\s*DemoModule\s*\}/);expect(source).not.toMatch(/\bDemoModule\b/)})});
