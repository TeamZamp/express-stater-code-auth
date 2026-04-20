import {
  Queue,
  QueueEvents,
  Worker,
  type Job,
  type JobsOptions,
  type Processor,
  type QueueEventsOptions,
  type QueueOptions,
  type WorkerOptions,
} from "bullmq";
import type Redis from "ioredis";

import { LoggerService } from "../logger-service/logger";
import { RedisClientService } from "../redis/client";

export class BullMQService {
  private static instance: BullMQService;
  private readonly redisClient: RedisClientService;
  private readonly logger =
    LoggerService.getInstance().withService("bullmq-service");
  private readonly queues = new Map<string, Queue>();
  private readonly workers = new Map<string, Worker<any, any, string>>();
  private readonly queueEvents = new Map<string, QueueEvents>();

  private constructor() {
    this.redisClient = RedisClientService.getInstance();
  }

  public static getInstance(): BullMQService {
    if (!BullMQService.instance) {
      BullMQService.instance = new BullMQService();
    }

    return BullMQService.instance;
  }

  private createConnection(): Redis {
    return this.redisClient.getClient().duplicate();
  }

  public createQueue(
    name: string,
    options?: Omit<QueueOptions, "connection">,
  ): Queue {
    const existingQueue = this.queues.get(name);

    if (existingQueue) {
      return existingQueue;
    }

    const queue = new Queue(name, {
      connection: this.createConnection(),
      defaultJobOptions: {
        removeOnComplete: 50,
        removeOnFail: 20,
      },
      ...options,
    });

    this.queues.set(name, queue);
    this.logger.info("BullMQ queue created", { queueName: name });

    return queue;
  }

  public createWorker<T = unknown, R = unknown, N extends string = string>(
    name: string,
    processor: Processor<T, R, N>,
    options?: Omit<WorkerOptions, "connection">,
  ): Worker<T, R, N> {
    const existingWorker = this.workers.get(name);

    if (existingWorker) {
      return existingWorker as unknown as Worker<T, R, N>;
    }

    const worker = new Worker<T, R, N>(name, processor, {
      connection: this.createConnection(),
      ...options,
    });

    worker.on("completed", (job: Job<T, R, N>) => {
      this.logger.info("BullMQ job completed", {
        queueName: name,
        jobId: job.id,
        jobName: job.name,
      });
    });

    worker.on("failed", (job, error) => {
      this.logger.error("BullMQ job failed", {
        queueName: name,
        jobId: job?.id,
        jobName: job?.name,
        error: error.message,
        stack: error.stack,
      });
    });

    this.workers.set(name, worker as unknown as Worker<any, any, string>);
    this.logger.info("BullMQ worker created", { queueName: name });

    return worker;
  }

  public createQueueEvents(
    name: string,
    options?: Omit<QueueEventsOptions, "connection">,
  ): QueueEvents {
    const existingQueueEvents = this.queueEvents.get(name);

    if (existingQueueEvents) {
      return existingQueueEvents;
    }

    const queueEvents = new QueueEvents(name, {
      connection: this.createConnection(),
      ...options,
    });

    this.queueEvents.set(name, queueEvents);
    this.logger.info("BullMQ queue events created", { queueName: name });

    return queueEvents;
  }

  public getQueue(name: string): Queue | undefined {
    return this.queues.get(name);
  }

  public async addJob<T>(
    queueName: string,
    jobName: string,
    data: T,
    options?: JobsOptions,
  ) {
    const queue = this.createQueue(queueName);
    return queue.add(jobName, data, options);
  }

  public async closeAll(): Promise<void> {
    await Promise.all([
      ...Array.from(this.workers.values()).map((worker) => worker.close()),
      ...Array.from(this.queueEvents.values()).map((events) => events.close()),
      ...Array.from(this.queues.values()).map((queue) => queue.close()),
    ]);

    this.workers.clear();
    this.queueEvents.clear();
    this.queues.clear();
    this.logger.info("All BullMQ resources closed");
  }
}

export const bullMQService = BullMQService.getInstance();
