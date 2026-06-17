#!/usr/bin/env bash
# ============================================================
# Smart Exchange — One-Time VPS Setup (Fedora)
# Run as root AFTER cloning the repo to /opt/smartexchange:
#
#   git clone <YOUR_REPO_URL> /opt/smartexchange
#   cd /opt/smartexchange
#   sudo bash deploy/setup.sh
#
# Idempotent — safe to re-run if interrupted.
# After it completes, edit .env then run: bash deploy/deploy.sh
# ============================================================
set -euo pipefail

APP_DIR="/opt/smartexchange"

if [ "$(id -u)" -ne 0 ]; then
    echo "Run as root:  sudo bash deploy/setup.sh"
    exit 1
fi

echo "=========================================="
echo " Smart Exchange — VPS Setup (Fedora)"
echo "=========================================="

# ── 1. System packages ────────────────────────────────────────
echo ""
echo "==> [1/6] Installing system packages"
dnf update -y
dnf install -y curl git fail2ban cronie logrotate

# ── 2. Docker ─────────────────────────────────────────────────
echo ""
echo "==> [2/6] Installing Docker"
if ! command -v docker &>/dev/null; then
    dnf install -y dnf-plugins-core
    dnf config-manager --add-repo https://download.docker.com/linux/fedora/docker-ce.repo
    dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable --now docker
    echo "    Docker installed"
else
    echo "    Docker already installed, skipping"
fi

# ── 3. Firewall (firewalld) ───────────────────────────────────
echo ""
echo "==> [3/6] Configuring firewall (firewalld)"
systemctl enable --now firewalld
firewall-cmd --set-default-zone=drop
firewall-cmd --permanent --zone=drop --add-service=ssh
firewall-cmd --permanent --zone=drop --add-service=http
firewall-cmd --permanent --zone=drop --add-service=https
firewall-cmd --reload
echo "    firewalld: SSH (22), HTTP (80), HTTPS (443) open"

# ── 4. Fail2ban ───────────────────────────────────────────────
echo ""
echo "==> [4/6] Configuring fail2ban"
cat > /etc/fail2ban/jail.local << 'EOF'
[DEFAULT]
bantime  = 3600
findtime = 600
maxretry = 5
ignoreip = 127.0.0.1/8

[sshd]
enabled = true
port    = 22
EOF
systemctl enable --now fail2ban
echo "    fail2ban configured"

# ── 5. Automatic security updates (dnf-automatic) ────────────
echo ""
echo "==> [5/6] Enabling automatic security updates"
dnf install -y dnf-automatic
sed -i 's/^apply_updates = .*/apply_updates = yes/' /etc/dnf/automatic.conf
sed -i 's/^upgrade_type = .*/upgrade_type = security/' /etc/dnf/automatic.conf
systemctl enable --now dnf-automatic-install.timer
echo "    dnf-automatic enabled (security updates only)"

# ── 6. Generate .env ─────────────────────────────────────────
echo ""
echo "==> [6/6] Generating .env"
cd "$APP_DIR"

if [ ! -f ".env" ]; then
    cp .env.example .env

    POSTGRES_PASS=$(openssl rand -hex 32)
    REDIS_PASS=$(openssl rand -hex 32)
    JWT_ACCESS=$(openssl rand -hex 48)
    JWT_REFRESH=$(openssl rand -hex 48)

    sed -i "s/CHANGE_ME_openssl_rand_hex_32/$POSTGRES_PASS/1" .env
    sed -i "s/CHANGE_ME_openssl_rand_hex_32/$REDIS_PASS/1"    .env
    # Replace _DIFFERENT first to avoid partial-match on the shorter pattern
    sed -i "s/CHANGE_ME_openssl_rand_hex_48_DIFFERENT/$JWT_REFRESH/" .env
    sed -i "s/CHANGE_ME_openssl_rand_hex_48/$JWT_ACCESS/"             .env

    echo "    .env created with random secrets"
    echo ""
    echo "    *** Edit /opt/smartexchange/.env:"
    echo "        CORS_ORIGINS, COOKIE_DOMAIN, PUBLIC_API_URL ***"
    echo "    *** then run: bash deploy/deploy.sh ***"
else
    echo "    .env already exists, skipping"
fi

# ── Cron: daily DB backup ─────────────────────────────────────
systemctl enable --now crond
mkdir -p /opt/backups/smartexchange
(crontab -l 2>/dev/null | grep -v "smartexchange-backup"; \
 echo "0 2 * * * /opt/smartexchange/deploy/backup.sh >> /var/log/smartexchange-backup.log 2>&1") \
 | crontab -
echo "    Cron: daily DB backup at 02:00"

# ── Done ─────────────────────────────────────────────────────
echo ""
echo "=========================================="
echo " Setup complete!"
echo "=========================================="
echo ""
echo " Next steps:"
echo "   1. nano /opt/smartexchange/.env"
echo "      — set CORS_ORIGINS=http://YOUR_DOMAIN"
echo "      — set COOKIE_DOMAIN=YOUR_DOMAIN"
echo "      — set PUBLIC_API_URL=http://YOUR_DOMAIN"
echo "      — add TELEGRAM_BOT_TOKEN if using Telegram"
echo ""
echo "   2. bash /opt/smartexchange/deploy/deploy.sh"
echo ""
echo "   3. After first deploy, seed the database once:"
echo "      docker exec smartx_backend npm run db:seed"
echo ""
echo " Site will be live at: http://YOUR_VPS_IP (port 80)"
echo ""
echo " --- Optional HTTPS (no nginx needed) ---"
echo " certbot certonly --standalone -d YOUR_DOMAIN --email YOUR_EMAIL --agree-tos"
echo " Then mount /etc/letsencrypt into the backend container and enable"
echo " NODE_HTTPS_CERT / NODE_HTTPS_KEY env vars in docker-compose.prod.yml."
