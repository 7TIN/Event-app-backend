import { Hono } from 'hono'
import { authRoutes } from './routes/auth'
import { eventRoutes } from './routes/events'
import { bookingRoutes } from './routes/bookings'

export const app = new Hono()

app.get('/', (c) => c.json({ status: 'ok' }))

app.route('/auth', authRoutes)
app.route('/events', eventRoutes)
app.route('/bookings', bookingRoutes)

app.notFound((c) => c.json({ error: 'Not found.' }, 404))
