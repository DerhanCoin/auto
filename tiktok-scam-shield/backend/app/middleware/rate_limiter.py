"""Rate limiting middleware using Redis."""
import time
from typing import Optional
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from app.services.cache import cache


class RateLimiterMiddleware(BaseHTTPMiddleware):
    """Simple rate limiting middleware using Redis sliding window."""

    def __init__(
        self,
        app,
        max_requests: int = 60,
        window_seconds: int = 60,
        exclude_paths: Optional[list] = None,
    ):
        super().__init__(app)
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.exclude_paths = exclude_paths or ["/health", "/docs", "/openapi.json", "/redoc"]

    async def dispatch(self, request: Request, call_next):
        path = request.url.path

        if any(path.startswith(exclude) for exclude in self.exclude_paths):
            return await call_next(request)

        client_ip = request.client.host
        key = f"rate_limit:{client_ip}:{path}"

        try:
            current = await cache.get(key)
            if current is None:
                await cache.set(key, 1, ttl=self.window_seconds)
            elif current >= self.max_requests:
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Rate limit exceeded. Try again later.",
                        "retry_after": self.window_seconds,
                    },
                )
            else:
                await cache.set(key, current + 1, ttl=self.window_seconds)
        except Exception:
            pass

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(self.max_requests)
        return response
