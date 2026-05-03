from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.models import Profile, Analysis, User
from app.services.cache import cache
from app.api.deps import get_current_user

router = APIRouter()


@router.get("/overview")
async def get_overview(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"dashboard:overview:{current_user.id}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    total = await db.execute(
        select(func.count(Profile.id)).where(Profile.user_id == current_user.id)
    )
    total_count = total.scalar() or 0

    risk_counts = {}
    for level in ["low", "medium", "high", "critical"]:
        result = await db.execute(
            select(func.count(Profile.id)).where(
                Profile.user_id == current_user.id,
                Profile.risk_level == level,
            )
        )
        risk_counts[level] = result.scalar() or 0

    avg_score = await db.execute(
        select(func.avg(Profile.risk_score)).where(Profile.user_id == current_user.id)
    )
    avg = avg_score.scalar() or 0

    recent = await db.execute(
        select(Profile)
        .where(Profile.user_id == current_user.id)
        .order_by(Profile.updated_at.desc())
        .limit(10)
    )
    recent_profiles = recent.scalars().all()

    data = {
        "total_profiles": total_count,
        "risk_distribution": risk_counts,
        "average_risk_score": round(float(avg), 2),
        "recent_profiles": [
            {
                "username": p.tiktok_username,
                "risk_score": p.risk_score,
                "risk_level": p.risk_level,
                "followers": p.followers_count,
            }
            for p in recent_profiles
        ],
    }

    await cache.set(cache_key, data, ttl=30)
    return data


@router.get("/risk-breakdown")
async def get_risk_breakdown(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"dashboard:risk-breakdown:{current_user.id}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(
            Analysis.risk_level,
            func.count(Analysis.id),
            func.avg(Analysis.overall_score),
        )
        .where(Analysis.user_id == current_user.id)
        .group_by(Analysis.risk_level)
    )
    rows = result.all()

    data = {
        "categories": [
            {
                "level": row[0],
                "count": row[1],
                "avg_score": round(float(row[2]), 2),
            }
            for row in rows
        ],
    }

    await cache.set(cache_key, data, ttl=30)
    return data


@router.get("/top-threats")
async def get_top_threats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"dashboard:top-threats:{current_user.id}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(Profile)
        .where(
            Profile.user_id == current_user.id,
            Profile.risk_level.in_(["high", "critical"]),
        )
        .order_by(Profile.risk_score.desc())
        .limit(20)
    )
    profiles = result.scalars().all()

    data = {
        "threats": [
            {
                "username": p.tiktok_username,
                "risk_score": p.risk_score,
                "risk_level": p.risk_level,
                "followers": p.followers_count,
                "following": p.following_count,
                "is_verified": p.is_verified,
            }
            for p in profiles
        ],
    }

    await cache.set(cache_key, data, ttl=30)
    return data


@router.get("/flag-analytics")
async def get_flag_analytics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"dashboard:flag-analytics:{current_user.id}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(Analysis)
        .where(Analysis.user_id == current_user.id)
        .order_by(Analysis.analyzed_at.desc())
        .limit(500)
    )
    analyses = result.scalars().all()

    flag_counts = {}
    for analysis in analyses:
        for flag in (analysis.flags or []):
            flag_counts[flag] = flag_counts.get(flag, 0) + 1

    sorted_flags = sorted(flag_counts.items(), key=lambda x: x[1], reverse=True)[:20]

    data = {
        "flags": [
            {"name": name, "count": count}
            for name, count in sorted_flags
        ],
    }

    await cache.set(cache_key, data, ttl=30)
    return data
