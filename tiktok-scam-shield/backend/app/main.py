from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
import sys

from app.api import profiles, analysis, reports, dashboard, blocker, auth, notifications, audit, health, websocket, admin, comparison, extension
from app.core.database import engine, Base
from app.middleware.rate_limiter import RateLimiterMiddleware
from app.middleware.audit import AuditMiddleware
from app.middleware.request_logger import RequestLoggerMiddleware
from app.services.cache import cache
from app.config.settings import get_settings

settings = get_settings()


async def lifespan(app: FastAPI):
    logger.remove()
    log_format = (
        "{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} | {message}"
        if settings.DEBUG
        else "{time:YYYY-MM-DD HH:mm:ss.SSS} | {level} | {name}:{function}:{line} | {message}"
    )
    logger.add(
        sys.stderr,
        level=settings.LOG_LEVEL if hasattr(settings, "LOG_LEVEL") else "INFO",
        format=log_format,
        colorize=settings.DEBUG,
    )
    logger.add(
        "logs/app_{time:YYYY-MM-DD}.log",
        rotation="10 MB",
        retention="7 days",
        level=settings.LOG_LEVEL if hasattr(settings, "LOG_LEVEL") else "INFO",
        format="{time:YYYY-MM-DD HH:mm:ss.SSS} | {level} | {name}:{function}:{line} | {message}",
        serialize=not settings.DEBUG,
    )

    logger.info("TikTok Scam Shield starting...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database initialized")
    yield
    logger.info("TikTok Scam Shield shutting down")
    await cache.close()


app = FastAPI(
    title="TikTok Scam Shield",
    description="Enterprise-grade scam detection and analysis platform",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(RequestLoggerMiddleware)

app.add_middleware(
    RateLimiterMiddleware,
    max_requests=60,
    window_seconds=60,
    exclude_paths=["/health", "/docs", "/openapi.json", "/redoc", "/api/v1/auth"],
)

app.add_middleware(AuditMiddleware)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(profiles.router, prefix="/api/v1/profiles", tags=["Profiles"])
app.include_router(analysis.router, prefix="/api/v1/analysis", tags=["Analysis"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["Reports"])
app.include_router(dashboard.router, prefix="/api/v1/dashboard", tags=["Dashboard"])
app.include_router(blocker.router, prefix="/api/v1/blocker", tags=["Blocker"])
app.include_router(notifications.router, prefix="/api/v1/notifications", tags=["Notifications"])
app.include_router(audit.router, prefix="/api/v1/audit", tags=["Audit"])
app.include_router(health.router, tags=["Health"])
app.include_router(websocket.router, tags=["WebSocket"])
app.include_router(admin.router, prefix="/api/v1/admin", tags=["Admin"])
app.include_router(comparison.router, prefix="/api/v1/profiles", tags=["Comparison"])
app.include_router(extension.router, prefix="/api/v1/profiles", tags=["Extension"])
