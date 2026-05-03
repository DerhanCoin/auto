from pydantic_settings import BaseSettings
from functools import lru_cache
import secrets


class Settings(BaseSettings):
    APP_NAME: str = "TikTok Scam Shield"
    VERSION: str = "1.0.0"
    DEBUG: bool = False

    DATABASE_URL: str = "sqlite+aiosqlite:///./scam_shield.db"

    TIKTOK_API_BASE_URL: str = "https://api.tiktok.com"
    TIKTOK_API_KEY: str = ""

    SCORING_THRESHOLD_LOW: float = 30.0
    SCORING_THRESHOLD_MEDIUM: float = 60.0
    SCORING_THRESHOLD_HIGH: float = 80.0

    MAX_BATCH_SIZE: int = 100
    REQUEST_TIMEOUT: int = 30

    REDIS_URL: str = "redis://localhost:6379/0"

    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    LOG_LEVEL: str = "INFO"

    JWT_SECRET_KEY: str = secrets.token_urlsafe(32)
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60
    JWT_REFRESH_DAYS: int = 30

    FRONTEND_URL: str = "http://localhost:3000"

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
