# TikTok Scam Shield - Enterprise Edition

Professional-grade scam detection and analysis platform for TikTok.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend Dashboard                        │
│                  React + TypeScript + Tailwind               │
└─────────────────────────┬───────────────────────────────────┘
                          │ REST / WebSocket
┌─────────────────────────▼───────────────────────────────────┐
│                     API Gateway                              │
│                   FastAPI (Python 3.11+)                     │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌──────────────┐ ┌──────────────────────┐  │
│  │   Profile   │ │   Scoring    │ │   Pattern Detection  │  │
│  │   Analyzer  │ │   Engine     │ │   (ML + Heuristic)   │  │
│  └─────────────┘ └──────────────┘ └──────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌──────────────┐ ┌──────────────────────┐  │
│  │   Report    │ │   Database   │ │   External Services  │  │
│  │   Generator │ │   (SQLite)   │ │   (TikTok API)       │  │
│  └─────────────┘ └──────────────┘ └──────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Features

- Multi-layered scam detection (heuristic + ML + pattern matching)
- Real-time profile scoring (0-100 risk scale)
- Batch analysis of multiple profiles
- Professional web dashboard with real-time updates
- Export reports (PDF, CSV, JSON)
- Configurable detection thresholds
- Historical tracking and trend analysis

## Quick Start

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Frontend
cd frontend
npm install
npm run dev
```

## Detection Categories

| Category | Weight | Description |
|----------|--------|-------------|
| Profile Authenticity | 25% | Bio, avatar, username patterns |
| Engagement Anomalies | 20% | Follower/following ratio, likes |
| Content Quality | 20% | Video patterns, spam links |
| Behavioral Signals | 15% | Account age, activity bursts |
| Network Analysis | 10% | Connection patterns, bot networks |
| External Signals | 10% | Cross-platform scam reports |

## License

Internal use only.
