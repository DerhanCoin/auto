import time
import shutil
import psutil
from fastapi import APIRouter
from loguru import logger
from sqlalchemy import text
from app.core.database import engine
from app.config.settings import get_settings

router = APIRouter()

START_TIME = time.time()

metrics = {
    "total_requests": 0,
    "total_response_time_ms": 0.0,
    "total_errors": 0,
    "active_users": 0,
    "total_profiles_analyzed": 0,
    "total_analyses_run": 0,
}


def increment_requests(response_time_ms: float, is_error: bool):
    metrics["total_requests"] += 1
    metrics["total_response_time_ms"] += response_time_ms
    if is_error:
        metrics["total_errors"] += 1


@router.get("/health")
async def health_check():
    return {"status": "healthy", "version": get_settings().VERSION}


@router.get("/health/detailed")
async def detailed_health_check():
    settings = get_settings()
    uptime_seconds = time.time() - START_TIME

    db_status = "ok"
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        db_status = "error"

    redis_status = "ok"
    try:
        from app.services.cache import cache
        await cache.client.ping()
    except Exception as e:
        logger.warning(f"Redis health check failed: {e}")
        redis_status = "unavailable"

    disk = shutil.disk_usage("/")
    memory = psutil.virtual_memory()

    return {
        "status": "healthy" if db_status == "ok" else "degraded",
        "version": settings.VERSION,
        "uptime_seconds": round(uptime_seconds, 2),
        "database": db_status,
        "redis": redis_status,
        "disk": {
            "total_gb": round(disk.total / (1024**3), 2),
            "used_gb": round(disk.used / (1024**3), 2),
            "free_gb": round(disk.free / (1024**3), 2),
            "usage_percent": round(disk.used / disk.total * 100, 2),
        },
        "memory": {
            "total_gb": round(memory.total / (1024**3), 2),
            "used_gb": round(memory.used / (1024**3), 2),
            "available_gb": round(memory.available / (1024**3), 2),
            "usage_percent": memory.percent,
        },
    }


@router.get("/metrics")
async def get_metrics():
    total = metrics["total_requests"]
    avg_response_time = (
        round(metrics["total_response_time_ms"] / total, 2) if total > 0 else 0
    )
    error_rate = round((metrics["total_errors"] / total * 100), 2) if total > 0 else 0

    return {
        "total_requests": total,
        "average_response_time_ms": avg_response_time,
        "error_rate_percent": error_rate,
        "active_users": metrics["active_users"],
        "total_profiles_analyzed": metrics["total_profiles_analyzed"],
        "total_analyses_run": metrics["total_analyses_run"],
    }
