const redisUrl = process.env.REDIS_URL

export const redisConnection = redisUrl
  ? (() => {
      const parsed = new URL(redisUrl)
      return {
        host: parsed.hostname,
        port: Number(parsed.port || 6379),
        username: parsed.username || undefined,
        password: parsed.password || undefined,
        tls: parsed.protocol === 'rediss:' ? {} : undefined,
      }
    })()
  : {
      host: process.env.REDIS_HOST ?? 'localhost',
      port: Number(process.env.REDIS_PORT ?? 6379),
    }
