# Smart Exchange

Dual-language (বাংলা / English) investment platform with multi-level referral
commissions, manual deposit/withdrawal via Telegram approval, daily-profit
accrual, lucky spin, and a full admin panel.

## Tech stack

| Layer | Stack |
|-------|-------|
| Frontend | React 18 · Vite · TypeScript · Tailwind · TanStack Query |
| Backend | Node 20 · Express · TypeScript · Prisma 7 · Zod |
| Data | PostgreSQL 16 · Redis 7 |
| Deploy | Docker Compose · Nginx · Cloudflare |

## Monorepo layout

```
.
├── backend/                  # Express + Prisma API (+ Telegram bot, accrual cron)
├── frontend/                 # React SPA (served by nginx in prod)
├── docker-compose.yml        # Local dev infra: Postgres + Redis
├── docker-compose.prod.yml   # Full production stack
└── .env.example              # Production env template
```

## Local development

```bash
# 1. Start Postgres + Redis
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env          # see backend/.env.example note below
npm install
npm run prisma:generate
npm run prisma:migrate        # create tables
npm run db:seed               # roles, permissions, super-admin, sample plans
npm run dev                   # http://localhost:4000/api/v1/health

# 3. Frontend (separate terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api → :4000)
```

The seed prints the super-admin login (default `+8801700000000` / `ChangeMe@12345`
— override with `SEED_ADMIN_PHONE` / `SEED_ADMIN_PASSWORD`). **Change it immediately.**

> For local backend dev outside Docker you need a `backend/.env`. The committed
> root `.env.example` targets the Docker production stack; create a minimal
> `backend/.env` pointing `DATABASE_URL` at `localhost:5432`.

## Production deployment

Full step-by-step guide for an Ubuntu VPS (Hostinger) with Cloudflare:
**[DEPLOYMENT.md](DEPLOYMENT.md)**.

Short version:

```bash
cp .env.example .env          # fill in real secrets
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec backend npm run db:seed
```

## Architecture highlights

- **Money integrity** — every balance change flows through `postLedger()` inside a
  DB transaction, writing an immutable `LedgerEntry` snapshot. Money is `Decimal(18,2)`, never float.
- **Auth** — bcrypt, short-lived JWT access tokens, hashed + rotated refresh tokens
  with family reuse-detection, httpOnly secure cookies, RBAC with per-route permissions.
- **Transactions** — deposits/withdrawals approved via admin panel **or** Telegram bot
  (same idempotent service); withdrawals hold funds until resolved.
- **Accrual** — idempotent daily-profit job (boot catch-up + 00:10 UTC); auto-completes expired plans.
- **Hardening** — Helmet/HSTS, CORS allow-list, HPP, layered rate limits, Zod validation, audit logging.

## Health checks

- Liveness: `GET /api/v1/health`
- Readiness (checks DB): `GET /api/v1/ready`

## Testing

```bash
cd backend && npm test          # money math, JWT, phone/referral
```

## API envelope

```jsonc
// success
{ "success": true, "data": { ... } }
// paginated
{ "success": true, "data": [...], "meta": { "total", "limit", "offset", "hasMore" } }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": {...} } }
```
