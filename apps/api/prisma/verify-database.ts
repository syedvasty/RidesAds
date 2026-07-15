import { PrismaClient } from '@prisma/client';

const db=new PrismaClient();
async function main(){
  const postgis=await db.$queryRaw<Array<{version:string}>>`SELECT postgis_version() AS version`;
  const failed=await db.$queryRaw<Array<{count:bigint}>>`SELECT COUNT(*)::bigint AS count FROM "_prisma_migrations" WHERE "finished_at" IS NULL OR "rolled_back_at" IS NOT NULL`;
  const required=await db.$queryRaw<Array<{name:string}>>`SELECT table_name AS name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('User','Campaign','Payment','PrivacyRequest','LegalHold')`;
  const missing=['User','Campaign','Payment','PrivacyRequest','LegalHold'].filter(name=>!required.some(table=>table.name===name));
  if(!postgis[0]?.version)throw new Error('PostGIS extension is unavailable');
  if(Number(failed[0]?.count??0n)!==0)throw new Error('Database contains failed or incomplete migrations');
  if(missing.length)throw new Error(`Required tables are missing: ${missing.join(', ')}`);
  process.stdout.write(`${JSON.stringify({status:'ok',postgis:postgis[0].version,requiredTables:required.length})}\n`);
}
void main().finally(()=>db.$disconnect()).catch(error=>{process.stderr.write(`${error instanceof Error?error.message:'Database verification failed'}\n`);process.exitCode=1});
