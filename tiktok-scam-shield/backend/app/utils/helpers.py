"""Utility functions for TikTok Scam Shield."""
import re
import hashlib
from datetime import datetime, timezone
from typing import Optional


def sanitize_username(username: str) -> str:
    """Clean and normalize a TikTok username."""
    username = username.strip().lstrip("@")
    username = re.sub(r"[^a-zA-Z0-9._]", "", username)
    return username.lower()


def is_valid_username(username: str) -> bool:
    """Validate TikTok username format."""
    pattern = r"^[a-zA-Z0-9._]{2,100}$"
    return bool(re.match(pattern, username))


def compute_risk_color(score: float) -> str:
    """Return hex color based on risk score."""
    if score < 30:
        return "#22c55e"
    elif score < 60:
        return "#f59e0b"
    elif score < 80:
        return "#f97316"
    else:
        return "#ef4444"


def compute_risk_label(score: float) -> str:
    """Return risk level label based on score."""
    if score < 30:
        return "low"
    elif score < 60:
        return "medium"
    elif score < 80:
        return "high"
    else:
        return "critical"


def format_number(num: int) -> str:
    """Format large numbers with K/M suffixes."""
    if num >= 1_000_000:
        return f"{num / 1_000_000:.1f}M"
    elif num >= 1_000:
        return f"{num / 1_000:.1f}K"
    return str(num)


def hash_session_id(session_id: str) -> str:
    """Create a non-reversible hash of a session ID for logging."""
    return hashlib.sha256(session_id.encode()).hexdigest()[:12]


def now_utc() -> datetime:
    """Return current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


def truncate_text(text: str, max_length: int = 100, suffix: str = "...") -> str:
    """Truncate text to a maximum length with a suffix."""
    if len(text) <= max_length:
        return text
    return text[: max_length - len(suffix)] + suffix
