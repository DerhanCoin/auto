"""Redis cache service for caching API responses."""
import json
from typing import Optional, Any

_cache_available = False
_aioredis = None

try:
    from redis import asyncio as aioredis
    _cache_available = True
    _aioredis = aioredis
except ImportError:
    pass


class RedisCache:
    """Redis-based caching service. Falls back to no-op if Redis is unavailable."""

    def __init__(self):
        self._redis = None
        self._initialized = False
        self._available = _cache_available

    async def get_client(self):
        if not self._available or _aioredis is None:
            return None
        if self._redis is None and not self._initialized:
            self._initialized = True
            try:
                from app.config.settings import get_settings
                settings = get_settings()
                self._redis = _aioredis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True,
                    encoding="utf-8",
                    socket_connect_timeout=2,
                    socket_timeout=2,
                )
                await self._redis.ping()
            except Exception:
                self._redis = None
                self._available = False
        return self._redis

    async def get(self, key: str) -> Optional[Any]:
        try:
            client = await self.get_client()
            if client is None:
                return None
            value = await client.get(key)
            if value is not None:
                return json.loads(value)
            return None
        except Exception:
            return None

    async def set(self, key: str, value: Any, ttl: int = 300) -> bool:
        try:
            client = await self.get_client()
            if client is None:
                return False
            serialized = json.dumps(value, default=str)
            await client.setex(key, ttl, serialized)
            return True
        except Exception:
            return False

    async def delete(self, key: str) -> bool:
        try:
            client = await self.get_client()
            if client is None:
                return False
            await client.delete(key)
            return True
        except Exception:
            return False

    async def clear_pattern(self, pattern: str) -> bool:
        try:
            client = await self.get_client()
            if client is None:
                return False
            keys = await client.keys(pattern)
            if keys:
                await client.delete(*keys)
            return True
        except Exception:
            return False

    async def close(self):
        if self._redis:
            try:
                await self._redis.aclose()
            except Exception:
                pass
            self._redis = None


cache = RedisCache()
