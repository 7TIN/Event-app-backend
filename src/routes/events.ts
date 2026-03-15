import { Hono } from 'hono'
import { authMiddleware, roleGuard } from '../middleware/auth'
import { db } from '../db'
import { notificationQueue } from '../queues/notificationQueue'

export const eventRoutes = new Hono()

eventRoutes.get('/', (c) => {
  const events = db.listEvents()
  return c.json({ events })
})

eventRoutes.get('/:id', (c) => {
  const eventId = c.req.param('id')
  const event = db.getEventById(eventId)
  if (!event) {
    return c.json({ error: 'Event not found.' }, 404)
  }
  return c.json({ event })
})

eventRoutes.post('/', authMiddleware, roleGuard('organizer'), async (c) => {
  const body = await c.req.json().catch(() => null)

  if (!body || typeof body.name !== 'string' || typeof body.date !== 'string' || typeof body.location !== 'string') {
    return c.json({ error: 'name, date, and location are required.' }, 422)
  }

  const capacity = Number(body.capacity)
  if (!Number.isInteger(capacity) || capacity <= 0) {
    return c.json({ error: 'capacity must be a positive integer.' }, 422)
  }

  const user = c.get('user')
  const event = db.createEvent({
    name: body.name,
    date: body.date,
    location: body.location,
    capacity,
    organizerId: user.id,
  })

  return c.json({ event }, 201)
})

eventRoutes.patch('/:id', authMiddleware, roleGuard('organizer'), async (c) => {
  const eventId = c.req.param('id')
  const body = await c.req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return c.json({ error: 'Update payload is required.' }, 422)
  }

  const updates: {
    name?: string
    date?: string
    location?: string
    capacity?: number
  } = {}

  if (typeof body.name === 'string') updates.name = body.name
  if (typeof body.date === 'string') updates.date = body.date
  if (typeof body.location === 'string') updates.location = body.location
  if (body.capacity !== undefined) {
    const capacity = Number(body.capacity)
    if (!Number.isInteger(capacity) || capacity <= 0) {
      return c.json({ error: 'capacity must be a positive integer.' }, 422)
    }
    updates.capacity = capacity
  }

  if (Object.keys(updates).length === 0) {
    return c.json({ error: 'No valid fields to update.' }, 422)
  }

  const user = c.get('user')
  const result = db.updateEvent(eventId, updates, user.id)
  if (!result.ok) {
    return c.json({ error: result.error }, result.status)
  }

  await notificationQueue.add('notify-bookers', {
    eventId: result.value.id,
    eventName: result.value.name,
    updateDetails: updates,
    updatedAt: result.value.updatedAt,
  })

  return c.json({ event: result.value })
})
