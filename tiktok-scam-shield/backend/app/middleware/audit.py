"""Audit trail middleware for logging write operations."""
import re
import json
from typing import Optional
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from loguru import logger

from app.core.database import async_session
from app.models.models import AuditLog
from app.services.auth import decode_token


WRITE_METHODS = {"POST", "PUT", "DELETE", "PATCH"}

SKIP_PATHS = [
    "/health",
    "/docs",
    "/openapi.json",
    "/redoc",
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/refresh",
]


def extract_user_id_from_request(request: Request) -> Optional[int]:
    auth_header = request.headers.get("authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]
        payload = decode_token(token)
        if payload and payload.get("sub"):
            try:
                return int(payload["sub"])
            except (ValueError, TypeError):
                return None
    return None


def extract_resource_type_and_id(path: str) -> tuple[str, Optional[int]]:
    cleaned = re.sub(r"^/api/v1/", "", path)
    parts = [p for p in cleaned.split("/") if p]
    if not parts:
        return "unknown", None
    resource_type = parts[0]
    resource_id = None
    if len(parts) > 1:
        try:
            resource_id = int(parts[1])
        except ValueError:
            resource_id = None
    return resource_type, resource_id


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.headers.get("x-real-ip") or request.client.host


class AuditMiddleware(BaseHTTPMiddleware):
    """Middleware that logs all write operations to the AuditLog model."""

    def __init__(self, app, skip_paths: Optional[list] = None):
        super().__init__(app)
        self.skip_paths = skip_paths or SKIP_PATHS

    async def dispatch(self, request: Request, call_next):
        if request.method not in WRITE_METHODS:
            return await call_next(request)

        if any(request.url.path.startswith(p) for p in self.skip_paths):
            return await call_next(request)

        response = await call_next(request)

        if response.status_code < 400:
            try:
                await self._log_audit_entry(request, response)
            except Exception as e:
                logger.error(f"Failed to write audit log: {e}")

        return response

    async def _log_audit_entry(self, request: Request, response: Response):
        user_id = extract_user_id_from_request(request)
        resource_type, resource_id = extract_resource_type_and_id(request.url.path)
        ip_address = get_client_ip(request)

        action = f"{request.method} {request.url.path}"

        details = {
            "method": request.method,
            "path": request.url.path,
            "query_params": dict(request.query_params) if request.query_params else None,
            "status_code": response.status_code,
        }

        if hasattr(request, "_body"):
            try:
                body = json.loads(request._body)
                details["request_body_keys"] = list(body.keys())
            except Exception:
                pass

        async with async_session() as session:
            audit_log = AuditLog(
                user_id=user_id,
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                ip_address=ip_address,
                details=details,
            )
            session.add(audit_log)
            await session.commit()

        logger.info(
            f"Audit: {action} | user={user_id} | resource={resource_type}:{resource_id} | ip={ip_address}"
        )
