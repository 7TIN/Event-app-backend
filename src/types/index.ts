export type Role = 'organizer' | 'customer'

export interface User {
  id: string
  email: string
  role: Role
  name: string | null
  createdAt: string
  updatedAt: string
}

export interface Event {
  id: string
  name: string
  date: string
  location: string
  capacity: number
  bookedSeats: number
  organizerId: string
  createdAt: string
  updatedAt: string
}

export interface Booking {
  id: string
  eventId: string
  customerId: string
  seats: number
  createdAt: string
}

export interface AuthUser {
  id: string
  email: string
  role: Role
  name: string | null
}

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; status: 400 | 401 | 403 | 404 | 409 | 422 }

declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser
  }
}
