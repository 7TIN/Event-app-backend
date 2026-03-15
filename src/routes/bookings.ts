import { Hono } from 'hono'
import { authMiddleware, roleGuard } from '../middleware/auth.ts'
// import { db } from '../db'
import { bookingQueue } from '../queues/bookingQueue.ts'
import { db } from '../db/index.ts'

export const bookingRoutes = new Hono()

bookingRoutes.post('/', authMiddleware, roleGuard('customer'), async (c) => {
  const body = await c.req.json().catch(() => null)

  if (!body || typeof body.eventId !== 'string') {
    return c.json({ error: 'eventId is required.' }, 422)
  }

  const seats = Number(body.seats)
  if (!Number.isInteger(seats) || seats <= 0) {
    return c.json({ error: 'seats must be a positive integer.' }, 422)
  }

  const user = c.get('user')
  const result = db.createBooking({
    eventId: body.eventId,
    customerId: user.id,
    seats,
  })

  if (!result.ok) {
    return c.json({ error: result.error }, result.status)
  }

  await bookingQueue.add('send-confirmation', {
    bookingId: result.value.booking.id,
    customerEmail: user.email,
    eventName: result.value.eventName,
    seats: result.value.booking.seats,
  })

  return c.json({ booking: result.value.booking }, 201)
})
