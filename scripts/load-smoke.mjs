import { performance } from 'node:perf_hooks';

const base=process.env.LOAD_TEST_URL;
if(!base)throw new Error('LOAD_TEST_URL is required');
const target=new URL(process.env.LOAD_TEST_PATH??'/ready',base);
if(process.env.LOAD_TEST_CONFIRM_HOST!==target.hostname)throw new Error('LOAD_TEST_CONFIRM_HOST must exactly match the target hostname');
if(process.env.ALLOW_LOAD_TEST!=='YES')throw new Error('Set ALLOW_LOAD_TEST=YES after confirming this is an authorized staging target');
const concurrency=Math.max(1,Math.min(50,Number(process.env.LOAD_TEST_CONCURRENCY??5)));
const durationSeconds=Math.max(5,Math.min(300,Number(process.env.LOAD_TEST_DURATION_SECONDS??30)));
const deadline=performance.now()+durationSeconds*1000;
const latencies=[];let completed=0,failed=0;
async function worker(){while(performance.now()<deadline){const started=performance.now();try{const response=await fetch(target,{headers:process.env.LOAD_TEST_BEARER_TOKEN?{authorization:`Bearer ${process.env.LOAD_TEST_BEARER_TOKEN}`}:{},signal:AbortSignal.timeout(10_000)});if(!response.ok)failed++;await response.arrayBuffer()}catch{failed++}finally{latencies.push(performance.now()-started);completed++}}}
await Promise.all(Array.from({length:concurrency},()=>worker()));latencies.sort((a,b)=>a-b);
const percentile=value=>latencies[Math.min(latencies.length-1,Math.floor(latencies.length*value))]??0;
const result={target:target.toString(),durationSeconds,concurrency,completed,failed,errorRate:completed?failed/completed:1,requestsPerSecond:completed/durationSeconds,p50Ms:Math.round(percentile(.50)),p95Ms:Math.round(percentile(.95)),p99Ms:Math.round(percentile(.99))};
process.stdout.write(`${JSON.stringify(result,null,2)}\n`);
if(result.errorRate>Number(process.env.LOAD_TEST_MAX_ERROR_RATE??0.01)||result.p95Ms>Number(process.env.LOAD_TEST_MAX_P95_MS??750))process.exitCode=1;
