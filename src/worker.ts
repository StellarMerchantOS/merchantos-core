import { Worker } from "bullmq";
import { Redis } from "ioredis";

const redis = new Redis(
  process.env.REDIS_URL ?? "redis://localhost:6379",
  { maxRetriesPerRequest: null }
);

const worker = new Worker(
  "merchantos-events",
  async (job) => {
    console.log("Received job:", job.name, job.id);
  },
  { connection: redis }
);

worker.on("completed", (job) => {
  console.log("Completed job:", job.id);
});

worker.on("failed", (job, error) => {
  console.error("Job failed:", job?.id, error);
});

console.log("MerchantOS worker is running.");

async function shutdown() {
  await worker.close();
  await redis.quit();
  process.exit(0);
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
