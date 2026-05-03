"""Audit log API endpoints."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.models.models import AuditLog, User
from app.api.deps import require_admin

router = APIRouter()


class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int]
    action: str
    resource_type: Optional[str]
    resource_id: Optional[int]
    details: Optional[dict]
    ip_address: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class AuditLogListResponse(BaseModel):
    logs: list[AuditLogResponse]
    total: int
    page: int
    page_size: int
    pages: int


@router.get("/", response_model=AuditLogListResponse)
async def list_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user_id: Optional[int] = Query(None),
    action: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(AuditLog)

    if user_id is not None:
        query = query.where(AuditLog.user_id == user_id)
    if action:
        query = query.where(AuditLog.action.ilike(f"%{action}%"))
    if resource_type:
        query = query.where(AuditLog.resource_type == resource_type)
    if date_from:
        query = query.where(AuditLog.created_at >= datetime.combine(date_from, datetime.min.time()))
    if date_to:
        query = query.where(AuditLog.created_at <= datetime.combine(date_to, datetime.max.time()))

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()

    query = query.order_by(desc(AuditLog.created_at))
    query = query.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(query)
    logs = result.scalars().all()

    pages = max(1, (total + page_size - 1) // page_size)

    return AuditLogListResponse(
        logs=logs,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/stats")
async def get_audit_stats(
    days: int = Query(30, ge=1, le=365),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    cutoff = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff = cutoff.replace(day=cutoff.day - days + 1) if days > 1 else cutoff

    actions_result = await db.execute(
        select(AuditLog.action, func.count().label("count"))
        .where(AuditLog.created_at >= cutoff)
        .group_by(AuditLog.action)
        .order_by(desc("count"))
    )
    actions_by_type = [{"action": row.action, "count": row.count} for row in actions_result.all()]

    top_users_result = await db.execute(
        select(AuditLog.user_id, func.count().label("count"))
        .where(AuditLog.created_at >= cutoff, AuditLog.user_id.isnot(None))
        .group_by(AuditLog.user_id)
        .order_by(desc("count"))
        .limit(10)
    )
    top_users = [{"user_id": row.user_id, "count": row.count} for row in top_users_result.all()]

    top_resources_result = await db.execute(
        select(AuditLog.resource_type, func.count().label("count"))
        .where(AuditLog.created_at >= cutoff, AuditLog.resource_type.isnot(None))
        .group_by(AuditLog.resource_type)
        .order_by(desc("count"))
        .limit(10)
    )
    top_resources = [{"resource_type": row.resource_type, "count": row.count} for row in top_resources_result.all()]

    total_result = await db.execute(
        select(func.count()).where(AuditLog.created_at >= cutoff)
    )
    total = total_result.scalar()

    write_methods_result = await db.execute(
        select(func.count()).where(
            AuditLog.created_at >= cutoff,
            AuditLog.action.like("POST%"),
        )
    )
    post_count = write_methods_result.scalar()

    write_methods_result = await db.execute(
        select(func.count()).where(
            AuditLog.created_at >= cutoff,
            AuditLog.action.like("PUT%"),
        )
    )
    put_count = write_methods_result.scalar()

    write_methods_result = await db.execute(
        select(func.count()).where(
            AuditLog.created_at >= cutoff,
            AuditLog.action.like("DELETE%"),
        )
    )
    delete_count = write_methods_result.scalar()

    write_methods_result = await db.execute(
        select(func.count()).where(
            AuditLog.created_at >= cutoff,
            AuditLog.action.like("PATCH%"),
        )
    )
    patch_count = write_methods_result.scalar()

    return {
        "period_days": days,
        "total_entries": total,
        "actions_by_type": actions_by_type,
        "by_method": {
            "POST": post_count,
            "PUT": put_count,
            "DELETE": delete_count,
            "PATCH": patch_count,
        },
        "top_users": top_users,
        "top_resources": top_resources,
    }
