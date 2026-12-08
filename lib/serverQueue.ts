/**
 * Hard-coded bounded async queue and concurrency limiter.
 * Queues burst traffic instead of letting concurrent requests crash the server.
 */

const MAX_CONCURRENT = 4;
const MAX_QUEUE_SIZE = 120;
const TASK_TIMEOUT_MS = 12_000;

interface QueueEntry<T> {
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

class ServerRequestQueue {
  private active = 0;
  private queue: QueueEntry<unknown>[] = [];

  getStats() {
    return {
      active: this.active,
      queued: this.queue.length,
      maxConcurrent: MAX_CONCURRENT,
      maxQueueSize: MAX_QUEUE_SIZE,
    };
  }

  enqueue<T>(fn: () => Promise<T>): Promise<T> {
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      return Promise.reject(new QueueFullError("Server queue is at capacity. Please try again shortly."));
    }

    return new Promise<T>((resolve, reject) => {
      this.queue.push({
        fn: fn as () => Promise<unknown>,
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.drain();
    });
  }

  private drain() {
    while (this.active < MAX_CONCURRENT && this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) break;

      this.active += 1;
      this.runWithTimeout(next.fn)
        .then(next.resolve)
        .catch(next.reject)
        .finally(() => {
          this.active = Math.max(0, this.active - 1);
          this.drain();
        });
    }
  }

  private runWithTimeout<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Moderation task timed out"));
      }, TASK_TIMEOUT_MS);

      fn()
        .then((res) => {
          clearTimeout(timer);
          resolve(res);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }
}

export class QueueFullError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QueueFullError";
  }
}

// Singleton across server invocations in the same Node process
const globalForQueue = globalThis as unknown as { __muralisQueue?: ServerRequestQueue };
export const serverQueue = globalForQueue.__muralisQueue ?? new ServerRequestQueue();
if (!globalForQueue.__muralisQueue) {
  globalForQueue.__muralisQueue = serverQueue;
}
