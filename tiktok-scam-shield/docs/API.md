# TikTok Scam Shield API Documentation

## Base URL
```
http://localhost:8000
```

## Health Check
```
GET /health
Response: {"status": "healthy", "version": "1.0.0"}
```

## Interactive Docs
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

---

## Profiles API

### List Profiles
```
GET /api/v1/profiles?skip=0&limit=50&risk_level=low
```
Returns paginated list of analyzed profiles sorted by risk score.

### Get Profile
```
GET /api/v1/profiles/{username}
```
Returns profile details with latest analysis.

### Analyze Profile
```
POST /api/v1/profiles/analyze/{username}
```
Fetches profile from TikTok, runs scam detection, saves to DB.

### Batch Analyze
```
POST /api/v1/profiles/batch/analyze
Body: {"usernames": ["user1", "user2", "user3"]}
```

### Stats Summary
```
GET /api/v1/profiles/stats/summary
```

---

## Analysis API

### List Analyses
```
GET /api/v1/analysis?skip=0&limit=50&risk_level=high
```

### Get Analysis
```
GET /api/v1/analysis/{analysis_id}
```

---

## Dashboard API

### Overview
```
GET /api/v1/dashboard/overview
```
Returns total profiles, risk distribution, average score, recent profiles.

### Risk Breakdown
```
GET /api/v1/dashboard/risk-breakdown
```

### Top Threats
```
GET /api/v1/dashboard/top-threats
```

### Flag Analytics
```
GET /api/v1/dashboard/flag-analytics
```
Returns top 20 most common detection flags.

---

## Reports API

### List Reports
```
GET /api/v1/reports
```

### Generate Report
```
POST /api/v1/reports/generate
Body: {"title": "My Report", "report_type": "summary", "profile_ids": [1, 2, 3]}
```

### Export Report
```
GET /api/v1/reports/{report_id}/export?format=json
GET /api/v1/reports/{report_id}/export?format=csv
GET /api/v1/reports/{report_id}/export?format=pdf
```

---

## Blocker API

### Login
```
POST /api/v1/blocker/login
Body: {"session_id": "your_tiktok_session_id"}
```

### Check Status
```
GET /api/v1/blocker/status
```

### Block User
```
POST /api/v1/blocker/block
Body: {"username": "scammer123"}
```

### Batch Block
```
POST /api/v1/blocker/block/batch
Body: {"usernames": ["user1", "user2"]}
```

### Report Live Stream
```
POST /api/v1/blocker/report-live
Body: {"username": "user", "reason": "misinformation"}
```
Valid reasons: misinformation, harassment, spam, dangerous, scam, fake, other

### Batch Report Live
```
POST /api/v1/blocker/report-live/batch
Body: {"usernames": ["user1", "user2"], "reason": "spam"}
```

---

## Rate Limiting
- 60 requests per minute per IP per endpoint
- Returns 429 with `retry_after` field when exceeded
- Health, docs, and openapi endpoints are excluded

---

## Error Responses
```
400: {"detail": "Error message"}
404: {"detail": "Not found"}
429: {"detail": "Rate limit exceeded", "retry_after": 60}
500: {"detail": "Internal server error"}
```

---

## Extension API (no auth required)

### Check Profile
```
GET /api/v1/profiles/check/{username}
Response: {"username": "user1", "is_blocked": false, "risk_score": 45.2, "risk_level": "medium"}
```

### Sync Blocked Users
```
POST /api/v1/profiles/sync
Body: {"blocked_users": ["user1", "user2"]}
Response: {"success": true, "synced_count": 2}
```

---

## Admin API (requires admin role)

### Create Backup
```
POST /api/v1/admin/backup
```

### List Backups
```
GET /api/v1/admin/backups
```

### Restore Backup
```
POST /api/v1/admin/restore
Body: {"filename": "scam_shield_20240101_120000.db"}
```

### Delete Backup
```
DELETE /api/v1/admin/backups/{filename}
```

### ML Model Status
```
GET /api/v1/admin/ml-model
Response: {"trained": true, "feature_count": 10, "n_estimators": 100}
```

### Train ML Model
```
POST /api/v1/admin/ml-model/train
Response: {"status": "trained", "samples": 400, "train_accuracy": 0.98}
```

---

## WebSocket

Connect to `/ws` for real-time updates:
- `analysis_complete` - when a profile analysis finishes
- `batch_progress` - progress updates during batch analysis
