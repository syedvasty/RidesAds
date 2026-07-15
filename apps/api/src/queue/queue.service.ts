import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Job, Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

export const RIDESADS_QUEUE = 'ridesads-jobs';
export type RidesAdsJobName = 'SESSION_VALIDATION' | 'FRAUD_SCORING' | 'MEDIA_INSPECTION';

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly connection: IORedis;
  private readonly queue: Queue;
  private worker?: Worker;

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) throw new Error('REDIS_URL is required');
    this.connection = new IORedis(redisUrl, { maxRetriesPerRequest: null, enableReadyCheck: true, lazyConnect: true });
    this.queue = new Queue(RIDESADS_QUEUE, { connection: this.connection, defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 2_000 }, removeOnComplete: { age: 86_400, count: 5_000 }, removeOnFail: false } });
  }

  async enqueue(name: RidesAdsJobName, data: Record<string, string>, idempotencyKey: string) {
    return this.queue.add(name, data, { jobId: idempotencyKey });
  }

  async health() {
    if (this.connection.status === 'wait') await this.connection.connect();
    const pong = await this.connection.ping();
    const counts = await this.queue.getJobCounts('waiting', 'active', 'delayed', 'failed');
    return { redis: pong === 'PONG' ? 'up' : 'down', queue: 'up', counts };
  }

  async failed(limit = 50) {
    const jobs = await this.queue.getFailed(0, Math.max(0, Math.min(limit, 100) - 1));
    return jobs.map(job => ({ id: job.id, name: job.name, attemptsMade: job.attemptsMade, failedReason: job.failedReason, timestamp: job.timestamp, finishedOn: job.finishedOn }));
  }

  async replay(id: string) {
    const job = await this.queue.getJob(id);
    if (!job) return null;
    if (!await job.isFailed()) throw new Error('Only failed jobs can be replayed');
    await job.retry('failed');
    return { id: job.id, name: job.name, status: 'waiting' };
  }

  async startWorker(processor: (job: Job) => Promise<unknown>) {
    if (this.worker) return;
    const workerConnection = this.connection.duplicate();
    this.worker = new Worker(RIDESADS_QUEUE, processor, { connection: workerConnection, concurrency: Number(process.env.WORKER_CONCURRENCY ?? 2), lockDuration: 60_000 });
    this.worker.on('completed', job => this.log('info', 'job_completed', job));
    this.worker.on('failed', (job, error) => this.log('error', 'job_failed', job, error));
    this.worker.on('error', error => this.logger.error(JSON.stringify({ event: 'worker_error', message: error.message })));
    await this.worker.waitUntilReady();
    this.logger.log(JSON.stringify({ event: 'worker_ready', queue: RIDESADS_QUEUE }));
  }

  private log(level: 'info' | 'error', event: string, job?: Job, error?: Error) {
    const payload = JSON.stringify({ event, queue: RIDESADS_QUEUE, jobId: job?.id, jobName: job?.name, attemptsMade: job?.attemptsMade, message: error?.message });
    level === 'error' ? this.logger.error(payload) : this.logger.log(payload);
  }

  async onModuleDestroy() { await this.worker?.close(); await this.queue.close(); if (this.connection.status !== 'end') await this.connection.quit(); }
}
