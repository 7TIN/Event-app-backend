import { Worker } from 'bullmq'
import { redisConnection } from '../lib/redis.ts'

export const bookingWorker = new Worker(
  'booking-confirmation',
  async (job) => {
    const { bookingId, customerEmail, eventName, seats } = job.data as {
      bookingId: string
      customerEmail: string
      eventName: string
      seats: number
    }

    await new Promise((resolve) => setTimeout(resolve, 200))

    console.log('[EMAIL] Booking confirmation sent')
    console.log(`  To: ${customerEmail}`)
    console.log(`  Event: ${eventName}`)
    console.log(`  Seats: ${seats}`)
    console.log(`  Booking ID: ${bookingId}`)
    console.log(`  Job ID: ${job.id}`)
  },
  {
    connection: redisConnection,
    concurrency: 5,
  }
)

bookingWorker.on('failed', (job, err) => {
  console.error(`[EMAIL] Job ${job?.id} failed: ${err.message}`)
})
