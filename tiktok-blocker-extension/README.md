# TikTok Blocker - Chrome Extension v2

Chrome extension that blocks TikTok access and integrates with **TikTok Scam Shield** backend for real-time scam analysis, user blocking, and live stream reporting.

## Features

- Blocks TikTok.com, www.tiktok.com, and m.tiktok.com
- Real-time scam analysis via Scam Shield backend
- Risk score badges on TikTok profiles
- Auto-block and auto-report scam accounts
- Batch blocking and reporting
- Backend integration with JWT auth
- TypeScript type definitions

## Installation

### Step 1: Download
```bash
git clone <repo-url>
cd tiktok-blocker-extension
npm install
```

### Step 2: Load Extension
1. Open Chrome → `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `tiktok-blocker-extension` folder

## Configuration

1. Click the extension icon → Settings section
2. Set Backend URL (default: `http://localhost:8000`)
3. Set JWT Token (from Scam Shield login)
4. Click "Save Settings"

## Usage

### Block/Unblock TikTok
- Toggle the main button to block/unblock all of TikTok

### Block Specific Users
1. Enter `@username` in the input field
2. Click "Add" to add to blocked list
3. User content will be hidden on TikTok

### Analyze a Profile
1. Enter username in "Analyze" field
2. Click "Analyze" to get scam risk score
3. View risk level, flags, and details

### Block Now / Report Live
- **Block Now**: Immediately blocks the user on TikTok
- **Report Live**: Reports the user's live stream
- **Block All Now**: Blocks all users in your list

### Settings
| Setting | Description |
|---------|-------------|
| Backend URL | Scam Shield API URL |
| JWT Token | Authentication token |
| User Blocking Toggle | Enable/disable auto-blocking |
| Report Reason | misinformation, harassment, spam, dangerous |

## Architecture

| File | Purpose |
|------|---------|
| `manifest.json` | Extension configuration (v3) |
| `background.js` | Service worker - navigation blocking, API calls |
| `content.js` | Content script - DOM monitoring, risk badges, auto-block |
| `popup.html/js` | Popup UI - controls, settings, analysis |
| `redirect.html` | Shown when TikTok is blocked |
| `types.d.ts` | TypeScript type definitions |

## API Integration

The extension communicates with Scam Shield backend:

```
GET  /api/v1/profiles/check/{username}  - Check if user is blocked/risky
POST /api/v1/profiles/sync              - Sync blocked users list
POST /api/v1/profiles/analyze/{username} - Full scam analysis
```

## Development

```bash
npm run test        # Run tests
npm run test:watch  # Watch mode
npm run typecheck   # TypeScript type checking
npm run lint        # ESLint
npm run build       # Build for production
npm run build:zip   # Build and create ZIP for Chrome Web Store
```

## Troubleshooting

### Backend not connecting?
1. Check Backend URL in settings
2. Verify backend is running: `curl http://localhost:8000/health`
3. Check CORS settings on backend

### Blocking not working?
1. Reload extension in `chrome://extensions`
2. Check "Block All Users" is enabled
3. Verify blocked users list is not empty

## License

MIT
