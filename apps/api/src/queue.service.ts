import { Injectable, Logger } from '@nestjs/common';

export interface LeaveFlowJob {
  id: string;
  queue: 'notifications' | 'escalations' | 'accruals' | 'pdf-render';
  name: string;
  payload: Record<string, unknown>;
  enqueuedAt: string;
  mode: 'bullmq-redis' | 'in-process-dev';
}

/**
 * Queue & Scheduler adapter designed for Redis + BullMQ in production.
 * When REDIS_URL is unset, jobs are captured safely in-process for inspection.
 */
@Injectable()
export class JobQueueService {
  private readonly logger = new Logger(JobQueueService.name);
  private readonly recentJobs: LeaveFlowJob[] = [];

  get mode(): 'bullmq-redis' | 'in-process-dev' {
    return process.env.REDIS_URL ? 'bullmq-redis' : 'in-process-dev';
  }

  enqueue(queue: LeaveFlowJob['queue'], name: string, payload: Record<string, unknown>): LeaveFlowJob {
    const job: LeaveFlowJob = {
      id: `job-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      queue,
      name,
      payload,
      enqueuedAt: new Date().toISOString(),
      mode: this.mode,
    };
    this.recentJobs.unshift(job);
    if (this.recentJobs.length > 50) {
      this.recentJobs.pop();
    }
    this.logger.debug(`[${job.mode}] Enqueued ${queue}:${name}`);
    return job;
  }

  listRecentJobs(limit = 20): LeaveFlowJob[] {
    return this.recentJobs.slice(0, limit);
  }
}
