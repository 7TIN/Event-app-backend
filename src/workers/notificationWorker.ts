import { Worker } from 'bullmq'
import { redisConnection } from '../lib/redis.ts'
import { db } from '../db/index.ts'

export const notificationWorker = new Worker(
  'event-notifications',
  async (job) => {
    const { eventId, eventName, updateDetails, updatedAt } = job.data as {
      eventId: string
      eventName: string
      updateDetails: Record<string, unknown>
      updatedAt: string
    }

    const bookers = db.listBookersByEvent(eventId)

    for (const customer of bookers) {
      console.log('[NOTIFY] Event update notification sent')
      console.log(`  To: ${customer.email}`)
      console.log(`  Event: ${eventName}`)
      console.log(`  Update: ${JSON.stringify(updateDetails)}`)
      console.log(`  Updated At: ${updatedAt}`)
      console.log(`  Booking ID: ${customer.bookingId}`)
    }

    console.log(`[NOTIFY] Notified ${bookers.length} customers for event ${eventId}`)
  },
  {
    connection: redisConnection,
    concurrency: 2,
  }
)

notificationWorker.on('failed', (job, err) => {
  console.error(`[NOTIFY] Job ${job?.id} failed: ${err.message}`)
})
