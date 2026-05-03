# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Extension API endpoints (`/profiles/check/{username}`, `/profiles/sync`)
- ML model management endpoints (status, training via admin API)
- Database seed script with demo data (8 profiles, 2 users)
- Production deployment guide and docker-compose.prod.yml
- Production nginx configuration with SSL support
- CI/CD pipeline (GitHub Actions) with test, build, and security scan jobs
- Frontend test suite (Vitest + React Testing Library)
- Celery/Redis broker configuration in settings
- LOG_LEVEL configuration setting
- Frontend vitest configuration

### Changed
- Backend Docker base image updated to Python 3.13
- .env.example expanded with all configuration options

## [1.0.0] - 2024-12-XX

### Added
- Multi-layered scam detection engine (username, bio, engagement, content, behavioral analysis)
- REST API with FastAPI for profile management, analysis, reports, and dashboard
- React + TypeScript frontend dashboard with Tailwind CSS
- Chrome browser extension for blocking scam accounts
- Batch profile analysis
- PDF and CSV report generation
- Risk scoring system (0-100 scale with low/medium/high/critical levels)
- Docker Compose setup for local development
