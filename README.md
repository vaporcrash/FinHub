# Finance Dashboard

A personal net worth, spending, and investment dashboard. Accounts are linked
via [Plaid](https://plaid.com), which handles the actual bank authentication —
this app never sees or stores your bank password.

## How account linking stays secure

- **Plaid Link** (the bank-auth widget) runs bank login entirely on Plaid's
  side. This app only ever receives a short-lived `public_token`.
- The server exchanges that for an `access_token` and immediately encrypts it
  (AES-256-GCM, `src/lib/crypto.ts`) before it touches the database — the
  plaintext token is never persisted or sent to the browser.
- Disconnecting an institution calls Plaid's `itemRemove`, revoking the token
  at Plaid, not just deleting our local copy.
- All pages require login (`src/proxy.ts` + `src/lib/require-session.ts`);
  API routes independently re-check the session (defense in depth) and are
  rate-limited per user.
- Security headers (CSP, HSTS, X-Frame-Options, etc.) are set in
  `next.config.ts`.

## Local development

Requires Docker (for local Postgres) and Node 20+.

```bash
docker compose up -d db        # starts local Postgres on :5432
cp .env.example .env           # fill in AUTH_SECRET, TOKEN_ENCRYPTION_KEY, Plaid keys
npx prisma migrate dev         # create the schema
node scripts/create-user.mjs you@example.com "a strong password"
npm run dev
```

Generate the two local secrets with:

```bash
openssl rand -base64 32                                                  # AUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" # TOKEN_ENCRYPTION_KEY
```

Get `PLAID_CLIENT_ID` / `PLAID_SECRET` from the
[Plaid dashboard](https://dashboard.plaid.com/team/keys) — the sandbox keys
work out of the box with fake test institutions (username `user_good`,
password `pass_good` in Plaid's Link sandbox flow).

There is deliberately **no public signup page** — this is a single/few-user
personal dashboard, not a multi-tenant app. `scripts/create-user.mjs` is how
you provision accounts.

## Deploying

1. Provision a hosted Postgres (Neon, Supabase, Railway, RDS, etc.) and set
   `DATABASE_URL`.
2. Deploy to Vercel (or any Next.js host). Set all vars from `.env.example`
   in the platform's environment settings — never commit `.env`.
3. Set `NEXTAUTH_URL` to your real deployed URL.
4. Generate fresh `AUTH_SECRET` / `TOKEN_ENCRYPTION_KEY` for production —
   don't reuse the local dev values.
5. Run `npx prisma migrate deploy` against the production database.
6. Move `PLAID_ENV` to `development` or `production` once you've completed
   Plaid's production access review, and swap in production Plaid keys.
7. Run `node scripts/create-user.mjs` (locally, pointed at the prod
   `DATABASE_URL`) to create your login.

**Note on rate limiting:** `src/lib/rate-limit.ts` is in-memory and scoped to
a single server instance. That's fine for one Vercel/Node instance; if you
scale to multiple instances, swap it for a shared store (e.g. Upstash Redis).

## Tech stack

Next.js 16 (App Router) · TypeScript · Prisma/Postgres · NextAuth (Credentials
+ JWT sessions) · Plaid Node SDK + react-plaid-link · Recharts · Tailwind CSS

## Project layout

- `src/lib/plaid.ts` — Plaid API client
- `src/lib/sync.ts` — pulls accounts/transactions/holdings from Plaid into Postgres
- `src/lib/crypto.ts` — AES-256-GCM encrypt/decrypt for access tokens
- `src/lib/data.ts` — all read queries, scoped by `userId`
- `src/app/api/plaid/*` — link token creation, token exchange, sync, disconnect
- `src/app/(dashboard)/*` — Overview, Transactions, Spending, Investments pages
