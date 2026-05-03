"""Celery configuration for async background tasks."""
import os
from celery import Celery
from app.config.settings import get_settings

settings = get_settings()

celery_app = Celery(
    "scam_shield",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=300,
    worker_prefetch_multiplier=1,
    task_acks_late=True,
)


@celery_app.task(bind=True, max_retries=3, default_retry_delay=60)
def analyze_profile_task(self, username: str) -> dict:
    """Async task to analyze a TikTok profile."""
    import asyncio
    from app.services.tiktok_api import tiktok_client
    from app.core.scoring import ScoringEngine

    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        profile_data = loop.run_until_complete(tiktok_client.get_profile(username))
        loop.close()

        if not profile_data:
            raise ValueError(f"Could not fetch profile for {username}")

        result = ScoringEngine.compute_score(profile_data)
        return {
            "username": username,
            "overall_score": result["overall_score"],
            "risk_level": result["risk_level"],
            "flags": result["flags"],
        }
    except Exception as exc:
        raise self.retry(exc=exc)


@celery_app.task(bind=True, max_retries=3, default_retry_delay=60)
def batch_analyze_task(self, usernames: list) -> list:
    """Async task to batch analyze multiple profiles."""
    results = []
    for username in usernames:
        try:
            result = analyze_profile_task.delay(username)
            results.append({"username": username, "task_id": result.id})
        except Exception:
            results.append({"username": username, "error": "Failed to queue"})
    return results


@celery_app.task(bind=True, max_retries=2, default_retry_delay=30)
def block_user_task(self, username: str) -> dict:
    """Async task to block a TikTok user."""
    import asyncio
    from app.services.blocker import blocker_client

    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        success = loop.run_until_complete(blocker_client.block_user(username))
        loop.close()
        return {"username": username, "success": success}
    except Exception as exc:
        raise self.retry(exc=exc)
