import { Queue } from 'bullmq'
import { redisConnection } from '../lib/redis'

export const notificationQueue = new Queue('event-notifications', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
})
