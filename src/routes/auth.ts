import { Hono } from 'hono'
import { sign } from 'hono/jwt'
import { db } from '../db'
import type { Role } from '../types'

const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret'
const jwtAlgorithm = 'HS256'
const tokenTtlSeconds = Number(process.env.JWT_TTL_SECONDS ?? 60 * 60 * 24 * 7)

const isRole = (value: unknown): value is Role =>
  value === 'organizer' || value === 'customer'

export const authRoutes = new Hono()

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null)

  if (!body || typeof body.email !== 'string' || !isRole(body.role)) {
    return c.json({ error: 'Email and role are required.' }, 422)
  }

  const name = typeof body.name === 'string' ? body.name : null
  const user = db.findOrCreateUser({
    email: body.email.toLowerCase(),
    role: body.role,
    name,
  })

  const now = Math.floor(Date.now() / 1000)
  const token = await sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      iat: now,
      exp: now + tokenTtlSeconds,
    },
    jwtSecret,
    jwtAlgorithm
  )

  return c.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
  })
})
