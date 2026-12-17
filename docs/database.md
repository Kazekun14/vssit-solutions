# PostgreSQL connection

`lib/db.ts` provides a lazy, server-only node-postgres pool. No connection is
opened until a query is executed or a client is checked out. The existing
homepage does not need database credentials.

## Setup

1. Provision a PostgreSQL database locally or with your chosen provider.
2. Copy `.env.example` to `.env.local` in the project root.
3. Replace `DATABASE_URL` with your real connection string. Percent-encode
   special characters in the username and password.
4. Restart the development server after changing environment variables.

`.env.local` is ignored by Git. Never place real credentials in `.env.example`
or prefix the connection variable with `NEXT_PUBLIC_`. In hosting environments,
set `DATABASE_URL` through the provider's secret/environment settings.

For a hosted database, use the provider's TLS configuration; use verified TLS
(for example, `sslmode=verify-full` with a trusted certificate). Do not disable
certificate verification. TLS options can be included in the connection URL.

## Future server-side usage

Import `getDb` from `@/lib/db` in Node.js server code only (not Client Components
or the Edge runtime). A connectivity check can use:

```ts
import { getDb } from "@/lib/db";

const result = await getDb().query("SELECT 1 AS ok");
```

Use SQL parameters (`$1`, `$2`, etc.) and a separate values array for user input;
never interpolate user input into SQL. `pool.query` automatically releases its
client. For transactions, use `pool.connect()` and release the client in a
`finally` block. Do not end the shared pool after each request.

Each application process uses at most 10 pooled connections. Account for the
number of application instances when choosing database connection limits.

This setup does not create a database, tables, migrations, contact endpoints,
email delivery, or authentication. Those are implemented separately. Email
sending uses an outbound HTTP/JSON email API configured via `EMAIL_API_URL`
(see `lib/email.ts` and `.env.example`).

Reference: https://node-postgres.com/features/pooling
