import { Database } from 'bun:sqlite'
import type { Booking, Event, Result, Role, User } from '../types'

const dbPath = process.env.DB_PATH ?? './event-booking.db'

export const sqlite = new Database(dbPath)

sqlite.exec('PRAGMA journal_mode = WAL;')
sqlite.exec('PRAGMA foreign_keys = ON;')

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL,
    name TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    location TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    booked_seats INTEGER NOT NULL DEFAULT 0,
    organizer_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (organizer_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    customer_id TEXT NOT NULL,
    seats INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events (id),
    FOREIGN KEY (customer_id) REFERENCES users (id)
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings (customer_id);
`)

type UserRow = {
  id: string
  email: string
  role: Role
  name: string | null
  created_at: string
  updated_at: string
}

type EventRow = {
  id: string
  name: string
  date: string
  location: string
  capacity: number
  booked_seats: number
  organizer_id: string
  created_at: string
  updated_at: string
}

type BookingRow = {
  id: string
  event_id: string
  customer_id: string
  seats: number
  created_at: string
}

type BookerRow = {
  email: string
  name: string | null
  customer_id: string
  booking_id: string
  seats: number
}

const selectUserByEmail = sqlite.prepare(
  'SELECT * FROM users WHERE email = ?'
)
const selectUserById = sqlite.prepare('SELECT * FROM users WHERE id = ?')
const insertUser = sqlite.prepare(
  `INSERT INTO users (id, email, role, name, created_at, updated_at)
   VALUES ($id, $email, $role, $name, $createdAt, $updatedAt)`
)

const insertEvent = sqlite.prepare(
  `INSERT INTO events (id, name, date, location, capacity, booked_seats, organizer_id, created_at, updated_at)
   VALUES ($id, $name, $date, $location, $capacity, $bookedSeats, $organizerId, $createdAt, $updatedAt)`
)
const selectEventById = sqlite.prepare('SELECT * FROM events WHERE id = ?')
const selectAllEvents = sqlite.prepare(
  'SELECT * FROM events ORDER BY created_at DESC'
)
const updateEventStmt = sqlite.prepare(
  `UPDATE events
   SET name = $name,
       date = $date,
       location = $location,
       capacity = $capacity,
       booked_seats = $bookedSeats,
       updated_at = $updatedAt
   WHERE id = $id`
)

const insertBooking = sqlite.prepare(
  `INSERT INTO bookings (id, event_id, customer_id, seats, created_at)
   VALUES ($id, $eventId, $customerId, $seats, $createdAt)`
)
const selectBookingsByEvent = sqlite.prepare(
  'SELECT * FROM bookings WHERE event_id = ?'
)
const selectBookersByEvent = sqlite.prepare(
  `SELECT users.email, users.name, bookings.customer_id, bookings.id as booking_id, bookings.seats
   FROM bookings
   INNER JOIN users ON users.id = bookings.customer_id
   WHERE bookings.event_id = ?`
)

const updateEventSeats = sqlite.prepare(
  `UPDATE events
   SET booked_seats = $bookedSeats,
       updated_at = $updatedAt
   WHERE id = $id`
)

const nowIso = () => new Date().toISOString()

const mapUser = (row: UserRow): User => ({
  id: row.id,
  email: row.email,
  role: row.role,
  name: row.name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapEvent = (row: EventRow): Event => ({
  id: row.id,
  name: row.name,
  date: row.date,
  location: row.location,
  capacity: row.capacity,
  bookedSeats: row.booked_seats,
  organizerId: row.organizer_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapBooking = (row: BookingRow): Booking => ({
  id: row.id,
  eventId: row.event_id,
  customerId: row.customer_id,
  seats: row.seats,
  createdAt: row.created_at,
})

export const db = {
  findUserByEmail(email: string): User | null {
    const row = selectUserByEmail.get(email) as UserRow | undefined
    return row ? mapUser(row) : null
  },

  findUserById(id: string): User | null {
    const row = selectUserById.get(id) as UserRow | undefined
    return row ? mapUser(row) : null
  },

  findOrCreateUser(input: { email: string; role: Role; name?: string | null }): User {
    const existing = selectUserByEmail.get(input.email) as UserRow | undefined
    if (existing) {
      return mapUser(existing)
    }

    const now = nowIso()
    const user: User = {
      id: crypto.randomUUID(),
      email: input.email,
      role: input.role,
      name: input.name ?? null,
      createdAt: now,
      updatedAt: now,
    }

    insertUser.run({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })

    return user
  },

  listEvents(): Event[] {
    const rows = selectAllEvents.all() as EventRow[]
    return rows.map(mapEvent)
  },

  getEventById(id: string): Event | null {
    const row = selectEventById.get(id) as EventRow | undefined
    return row ? mapEvent(row) : null
  },

  createEvent(input: {
    name: string
    date: string
    location: string
    capacity: number
    organizerId: string
  }): Event {
    const now = nowIso()
    const event: Event = {
      id: crypto.randomUUID(),
      name: input.name,
      date: input.date,
      location: input.location,
      capacity: input.capacity,
      bookedSeats: 0,
      organizerId: input.organizerId,
      createdAt: now,
      updatedAt: now,
    }

    insertEvent.run({
      id: event.id,
      name: event.name,
      date: event.date,
      location: event.location,
      capacity: event.capacity,
      bookedSeats: event.bookedSeats,
      organizerId: event.organizerId,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    })

    return event
  },

  updateEvent(
    id: string,
    updates: Partial<Pick<Event, 'name' | 'date' | 'location' | 'capacity'>>,
    organizerId: string
  ): Result<Event> {
    const current = db.getEventById(id)

    if (!current) {
      return { ok: false, status: 404, error: 'Event not found.' }
    }

    if (current.organizerId !== organizerId) {
      return { ok: false, status: 403, error: 'Not allowed to update this event.' }
    }

    const nextCapacity = updates.capacity ?? current.capacity
    if (nextCapacity < current.bookedSeats) {
      return {
        ok: false,
        status: 409,
        error: 'Capacity cannot be less than booked seats.',
      }
    }

    const updated: Event = {
      ...current,
      name: updates.name ?? current.name,
      date: updates.date ?? current.date,
      location: updates.location ?? current.location,
      capacity: nextCapacity,
      updatedAt: nowIso(),
    }

    updateEventStmt.run({
      id: updated.id,
      name: updated.name,
      date: updated.date,
      location: updated.location,
      capacity: updated.capacity,
      bookedSeats: updated.bookedSeats,
      updatedAt: updated.updatedAt,
    })

    return { ok: true, value: updated }
  },

  createBooking: sqlite.transaction(
    (input: { eventId: string; customerId: string; seats: number }): Result<{ booking: Booking; eventName: string }> => {
      if (input.seats <= 0) {
        return { ok: false, status: 422, error: 'Seats must be greater than 0.' }
      }

      const eventRow = selectEventById.get(input.eventId) as EventRow | undefined
      if (!eventRow) {
        return { ok: false, status: 404, error: 'Event not found.' }
      }

      if (eventRow.booked_seats + input.seats > eventRow.capacity) {
        return { ok: false, status: 409, error: 'Not enough seats available.' }
      }

      const now = nowIso()
      const booking: Booking = {
        id: crypto.randomUUID(),
        eventId: input.eventId,
        customerId: input.customerId,
        seats: input.seats,
        createdAt: now,
      }

      insertBooking.run({
        id: booking.id,
        eventId: booking.eventId,
        customerId: booking.customerId,
        seats: booking.seats,
        createdAt: booking.createdAt,
      })

      updateEventSeats.run({
        id: input.eventId,
        bookedSeats: eventRow.booked_seats + input.seats,
        updatedAt: now,
      })

      return { ok: true, value: { booking, eventName: eventRow.name } }
    }
  ),

  listBookingsByEvent(eventId: string): Booking[] {
    const rows = selectBookingsByEvent.all(eventId) as BookingRow[]
    return rows.map(mapBooking)
  },

  listBookersByEvent(eventId: string): Array<{ email: string; name: string | null; customerId: string; bookingId: string; seats: number }> {
    const rows = selectBookersByEvent.all(eventId) as BookerRow[]
    return rows.map((row) => ({
      email: row.email,
      name: row.name,
      customerId: row.customer_id,
      bookingId: row.booking_id,
      seats: row.seats,
    }))
  },
}
