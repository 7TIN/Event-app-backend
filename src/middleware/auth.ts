import type { MiddlewareHandler } from 'hono'
import { verify } from 'hono/jwt'
import type { AuthUser, Role } from '../types'

const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret'
const jwtAlgorithm = 'HS256'

const isRole = (value: unknown): value is Role =>
  value === 'organizer' || value === 'customer'

export const authMiddleware: MiddlewareHandler = async (c, next) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Missing or invalid Authorization header.' }, 401)
  }

  const token = authHeader.slice('Bearer '.length).trim()
  if (!token) {
    return c.json({ error: 'Missing token.' }, 401)
  }

  try {
    const payload = await verify(token, jwtSecret, jwtAlgorithm)
    const user: AuthUser = {
      id: String(payload.sub ?? ''),
      email: String(payload.email ?? ''),
      role: payload.role as Role,
      name: (payload.name ?? null) as string | null,
    }

    if (!user.id || !user.email || !isRole(user.role)) {
      return c.json({ error: 'Invalid token payload.' }, 401)
    }

    c.set('user', user)
    await next()
  } catch (error) {
    return c.json({ error: 'Invalid or expired token.' }, 401)
  }
}

export const roleGuard = (role: Role): MiddlewareHandler => {
  return async (c, next) => {
    const user = c.get('user')
    if (!user || user.role !== role) {
      return c.json({ error: 'Forbidden for this role.' }, 403)
    }
    await next()
  }
}
