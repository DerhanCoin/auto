# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Integration with TikTok Scam Shield backend API
- Batch block and batch report operations
- Reason-based reporting (misinformation, harassment, spam, dangerous)

## [2.0.0] - 2025-04-05

### Added
- Manifest V3 Chrome extension
- TikTok URL blocking with custom redirect page
- Per-user content blocking via DOM MutationObserver
- Blocked user management (add/remove/list)
- Auto-reporting of live streams for blocked users
- Direct TikTok API blocking via /passport/web/block/
- UI-based blocking fallback when API fails
- Popup UI with toggle, user management, block/report buttons
- Reason selector for reporting (misinformation, harassment, spam, dangerous)
- "Block All Now" batch operation

### Changed
- Upgraded from Manifest V2 to V3
- Replaced webRequest with declarativeNetRequest patterns
- Improved content script DOM monitoring performance

## [1.0.0] - 2024-12-XX

### Added
- Initial Chrome extension for blocking TikTok accounts
- Basic popup UI
- Background worker for extension lifecycle
- Redirect page for blocked accounts
