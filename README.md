To install dependencies:
```sh
bun install
```

Prereqs:
- Redis running (use REDIS_URL or REDIS_HOST/REDIS_PORT)

To run API:
```sh
bun run dev
```

To run workers (separate terminals):
```sh
bun run worker:booking
bun run worker:notification
```

Env vars (optional):
- PORT (default 3000)
- JWT_SECRET (default dev-secret)
- JWT_TTL_SECONDS (default 604800)
- REDIS_URL or REDIS_HOST/REDIS_PORT
- DB_PATH (default ./event-booking.db)

Open http://localhost:3000
