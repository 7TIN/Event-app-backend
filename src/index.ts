import { app } from './app.ts'

export default {
  port: process.env.PORT ?? 3000,
  fetch: app.fetch,
}
