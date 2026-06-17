# Smart Exchange — Production Deployment (Ubuntu 24.04 LTS)

**Stack:** Everything runs in Docker.  Host nginx terminates TLS via Let's Encrypt
and proxies to the frontend container, which in turn proxies `/api/` to the backend
over the Docker internal network.  No Cloudflare required.

```
                            ┌──────────────────── VPS (Ubuntu 24.04) ─────────────────────┐
 User ──HTTPS──> nginx :443 ──> 127.0.0.1:8080 ──> smartx_frontend (nginx)               │
  (Let's Encrypt TLS)            [frontend container]    │                                 │
                                    serves SPA            └──> smartx_backend :4000        │
                                                               (Node / Express)            │
                                                                    │        │             │
                                                          smartx_postgres  smartx_redis   │
                                                          (Docker internal network only)   │
                            └────────────────────────────────────────────────────────────┘
```

## Prerequisites

- Ubuntu 24.04 LTS VPS with a public IP
- Domain `smartexchange.online` A-record pointing at the VPS IP
- SSH root access
- Repo pushed to GitHub

---

## 1. First-time VPS setup

SSH into the VPS as root, clone the repo, and run the setup script once:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git /opt/smartexchange
cd /opt/smartexchange
bash deploy/setup.sh
```

`setup.sh` automatically:
- Installs Docker, nginx, certbot, ufw, fail2ban
- Opens ports 22, 80, 443 in the firewall
- Gets a Let's Encrypt certificate for `smartexchange.online`
- Generates a `.env` file with random secrets
- Schedules daily DB backups (02:00) and certbot renewal (03:00, 15:00)

---

## 2. Configure secrets

```bash
nano /opt/smartexchange/.env
```

The only values you **must** fill in manually (everything else was auto-generated):

| Variable | Where to get it |
|---|---|
| `TELEGRAM_BOT_TOKEN` | @BotFather → `/newbot` or `/token` |
| `TELEGRAM_ADMIN_CHAT_ID` | @userinfobot — your admin Telegram user ID |

Leave Telegram fields empty to disable the bot.

---

## 3. Deploy

```bash
cd /opt/smartexchange
bash deploy/deploy.sh
```

This builds Docker images, starts all containers, waits for the backend health
check to pass, and reloads nginx.

---

## 4. Seed the database (first deploy only)

```bash
docker exec smartx_backend npm run db:seed
```

Log in with the seeded admin account and **change the password immediately**.

---

## 5. Updating

Every update is a single command:

```bash
cd /opt/smartexchange && bash deploy/deploy.sh
```

It pulls the latest code, rebuilds images, and does a zero-downtime container
replacement.  Migrations run automatically when the backend container starts.

---

## Operations reference

```bash
# Container status
docker compose -f docker-compose.prod.yml ps

# Backend logs (live)
docker logs smartx_backend -f

# All service logs
docker compose -f docker-compose.prod.yml logs -f

# Restart a single container
docker restart smartx_backend

# Health checks
curl -I https://smartexchange.online/api/v1/health     # public (HTTPS)
curl    http://127.0.0.1:4000/api/v1/health            # direct (on VPS)

# Manual DB backup
bash /opt/smartexchange/deploy/backup.sh

# Restore from backup
gunzip -c /opt/backups/smartexchange/db-YYYY-MM-DD_*.sql.gz \
    | docker exec -i smartx_postgres psql -U smartx_prod -d smartexchange

# Renew TLS cert manually (auto-runs via cron)
certbot renew && systemctl reload nginx

# Check certbot renewal timer
certbot certificates
```

---

## Security notes

| Layer | What's in place |
|---|---|
| Firewall | UFW: only 22, 80, 443 open |
| Brute-force | fail2ban on SSH + nginx |
| TLS | Let's Encrypt, TLS 1.2/1.3 only, OCSP stapling |
| Headers | HSTS, X-Frame-Options, CSP, no-sniff, XSS protection |
| Database | Never exposed outside Docker internal network |
| Redis | Never exposed outside Docker internal network |
| Backend | Never exposed to host — only reachable via frontend container |
| Container user | Backend runs as non-root (`nodejs:1001`) |
| OS patches | Automatic security updates via unattended-upgrades |
| Backups | Daily pg_dump to `/opt/backups/smartexchange/`, kept 7 days |

---

## File layout (on the VPS)

```
/opt/smartexchange/          ← repo root (git pull here)
├── .env                     ← real secrets, never committed
├── docker-compose.prod.yml  ← full stack definition
├── backend/                 ← Node.js API (Dockerfile inside)
├── frontend/                ← React SPA (Dockerfile inside)
└── deploy/
    ├── setup.sh             ← one-time server setup
    ├── deploy.sh            ← every-deploy script
    ├── backup.sh            ← runs daily via cron
    └── nginx-smartexchange.conf  ← installed to /etc/nginx/sites-available/

/etc/letsencrypt/            ← TLS certs (managed by certbot)
/opt/backups/smartexchange/  ← daily DB dumps
```
