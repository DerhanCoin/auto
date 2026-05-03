# Production Deployment Guide

## Prerequisites

- Docker 24+ and Docker Compose v2
- Domain name (optional, for HTTPS)
- SSL certificates (Let's Encrypt recommended)
- Server: 2+ CPU cores, 4GB+ RAM, 20GB+ disk

## Quick Deploy

```bash
# 1. Clone repository
git clone <repo-url> && cd tiktok-scam-shield

# 2. Configure environment
cp .env.example .env
nano .env
```

Required environment variables:
```
JWT_SECRET_KEY=<generate-with: openssl rand -base64 32>
DEBUG=false
FRONTEND_URL=https://your-domain.com
TIKTOK_API_KEY=<your-api-key-if-available>
```

```bash
# 3. Start all services
docker compose -f docker-compose.yml up -d --build

# 4. Seed demo data (optional)
docker compose exec backend python scripts/seed_db.py

# 5. Train ML model (optional, needs data first)
docker compose exec backend python -c "from app.core.ml_classifier import train_model; print(train_model())"

# 6. Verify
curl -f http://localhost/health
```

## Production docker-compose.yml

For production, use the provided `deployment/docker-compose.prod.yml`:

```bash
docker compose -f deployment/docker-compose.prod.yml up -d --build
```

This adds:
- Traefik reverse proxy with automatic HTTPS
- Resource limits for containers
- Health checks
- Log rotation

## Manual Nginx Setup

If not using Docker Compose nginx:

```bash
sudo apt install nginx certbot python3-certbot-nginx
sudo cp deployment/nginx.prod.conf /etc/nginx/sites-available/scam-shield
sudo ln -s /etc/nginx/sites-available/scam-shield /etc/nginx/sites-enabled/
sudo certbot --nginx -d your-domain.com
```

## Backup Strategy

```bash
# Manual backup
docker compose exec backend python scripts/backup_db.py

# Restore
docker compose exec backend python scripts/restore_db.py --file <backup-file>

# Automated (add to crontab)
0 2 * * * cd /path/to/project && docker compose exec backend python scripts/backup_db.py
```

## Monitoring

```bash
# Check service health
docker compose ps

# View logs
docker compose logs -f backend
docker compose logs -f frontend

# Resource usage
docker stats
```

## Scaling

```bash
# Scale celery workers
docker compose up -d --scale celery-worker=3

# Scale with specific worker count
docker compose up -d --scale celery-worker=4 --scale celery-beat=1
```

## Troubleshooting

### Backend won't start
```bash
docker compose logs backend
docker compose exec backend python -c "from app.main import app; print('OK')"
```

### Database issues
```bash
docker compose exec backend python scripts/init_db.py
```

### Redis connection refused
```bash
docker compose restart redis
docker compose logs redis
```

## Security Checklist

- [ ] JWT_SECRET_KEY is strong and unique
- [ ] DEBUG=false in production
- [ ] HTTPS enabled
- [ ] Firewall rules configured
- [ ] Regular backups scheduled
- [ ] Docker secrets for sensitive data
- [ ] Rate limiting enabled (default: 60 req/min)
- [ ] CORS configured for specific domain
