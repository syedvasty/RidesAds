import { access } from 'node:fs/promises';

const required=['apps/api/dist/main.js','apps/api/dist/worker.js','apps/advertiser-web/.next/BUILD_ID','apps/admin-web/.next/BUILD_ID'];
for(const file of required)await access(new URL(`../${file}`,import.meta.url));
process.stdout.write(`Validated ${required.length} production build artifacts\n`);
