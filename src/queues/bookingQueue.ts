import { Queue } from 'bullmq'
import { redisConnection } from '../lib/redis'

export const bookingQueue = new Queue('booking-confirmation', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
})
