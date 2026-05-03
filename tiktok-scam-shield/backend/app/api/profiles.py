from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime

from app.core.database import get_db
from app.models.models import Profile, Analysis
from app.services.tiktok_api import tiktok_client
from app.core.scoring import ScoringEngine
from app.services.cache import cache
from app.api.deps import get_current_user
from app.models.models import User
from app.api.websocket import manager

router = APIRouter()


class ProfileResponse(BaseModel):
    id: int
    tiktok_username: str
    display_name: Optional[str]
    bio: Optional[str]
    followers_count: int
    following_count: int
    likes_count: int
    videos_count: int
    risk_score: float
    risk_level: str
    is_verified: bool
    is_private: bool
    last_updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class ProfileAnalysisResponse(BaseModel):
    profile: ProfileResponse
    analysis: dict


class BatchAnalyzeRequest(BaseModel):
    usernames: List[str] = Field(..., min_length=1, max_length=100)


@router.get("/", response_model=List[ProfileResponse])
async def list_profiles(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    risk_level: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cache_key = f"profiles:list:{current_user.id}:{skip}:{limit}:{risk_level}"
    cached = await cache.get(cache_key)
    if cached:
        return cached

    query = select(Profile).where(Profile.user_id == current_user.id)
    if risk_level:
        query = query.where(Profile.risk_level == risk_level)
    query = query.order_by(Profile.risk_score.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    profiles = result.scalars().all()

    profile_list = [
        {
            "id": p.id,
            "tiktok_username": p.tiktok_username,
            "display_name": p.display_name,
            "bio": p.bio,
            "followers_count": p.followers_count,
            "following_count": p.following_count,
            "likes_count": p.likes_count,
            "videos_count": p.videos_count,
            "risk_score": p.risk_score,
            "risk_level": p.risk_level,
            "is_verified": p.is_verified,
            "is_private": p.is_private,
            "last_updated_at": p.last_updated_at,
        }
        for p in profiles
    ]

    await cache.set(cache_key, profile_list, ttl=60)
    return profile_list


@router.get("/{username}", response_model=ProfileAnalysisResponse)
async def get_profile(
    username: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Profile).where(
            Profile.tiktok_username == username,
            Profile.user_id == current_user.id,
        )
    )
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    analysis_result = await db.execute(
        select(Analysis)
        .where(
            Analysis.tiktok_username == username,
            Analysis.user_id == current_user.id,
        )
        .order_by(Analysis.analyzed_at.desc())
        .limit(1)
    )
    analysis = analysis_result.scalar_one_or_none()

    return ProfileAnalysisResponse(
        profile=profile,
        analysis=analysis.details if analysis else {},
    )


@router.post("/analyze/{username}", response_model=ProfileAnalysisResponse)
async def analyze_profile(
    username: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.utils.helpers import sanitize_username
    username = sanitize_username(username)

    profile_data = await tiktok_client.get_profile(username)
    if not profile_data:
        raise HTTPException(status_code=400, detail="Could not fetch profile")

    result = await db.execute(
        select(Profile).where(
            Profile.tiktok_username == username,
            Profile.user_id == current_user.id,
        )
    )
    profile = result.scalar_one_or_none()

    if profile:
        profile.display_name = profile_data.get("display_name")
        profile.bio = profile_data.get("bio")
        profile.followers_count = profile_data.get("followers_count", 0)
        profile.following_count = profile_data.get("following_count", 0)
        profile.likes_count = profile_data.get("likes_count", 0)
        profile.videos_count = profile_data.get("videos_count", 0)
        profile.is_verified = profile_data.get("is_verified", False)
        profile.is_private = profile_data.get("is_private", False)
        profile.raw_data = profile_data.get("raw_data")
        profile.raw_data = profile_data.get("raw_data")
    else:
        profile = Profile(
            user_id=current_user.id,
            tiktok_username=username,
            tiktok_user_id=profile_data.get("user_id"),
            display_name=profile_data.get("display_name"),
            bio=profile_data.get("bio"),
            followers_count=profile_data.get("followers_count", 0),
            following_count=profile_data.get("following_count", 0),
            likes_count=profile_data.get("likes_count", 0),
            videos_count=profile_data.get("videos_count", 0),
            is_verified=profile_data.get("is_verified", False),
            is_private=profile_data.get("is_private", False),
            raw_data=profile_data.get("raw_data"),
        )
        db.add(profile)

    await db.flush()

    analysis_result = ScoringEngine.compute_score(profile_data)

    analysis = Analysis(
        profile_id=profile.id,
        user_id=current_user.id,
        tiktok_username=username,
        overall_score=analysis_result["overall_score"],
        risk_level=analysis_result["risk_level"],
        profile_authenticity_score=analysis_result["component_scores"]["profile_authenticity"],
        engagement_anomaly_score=analysis_result["component_scores"]["engagement_anomaly"],
        content_quality_score=analysis_result["component_scores"]["content_quality"],
        behavioral_signal_score=analysis_result["component_scores"]["behavioral_signal"],
        network_analysis_score=analysis_result["component_scores"]["network_analysis"],
        external_signal_score=analysis_result["component_scores"]["external_signal"],
        flags=analysis_result["flags"],
        details=analysis_result["details"],
        recommendations=analysis_result["recommendations"],
    )
    db.add(analysis)

    profile.risk_score = analysis_result["overall_score"]
    profile.risk_level = analysis_result["risk_level"]

    await db.commit()
    await db.refresh(profile)

    await manager.send_analysis_complete(
        user_id=str(current_user.id),
        username=username,
        risk_score=analysis_result["overall_score"],
        risk_level=analysis_result["risk_level"],
    )

    return ProfileAnalysisResponse(
        profile=profile,
        analysis=analysis_result,
    )


@router.post("/batch/analyze")
async def batch_analyze(
    request: BatchAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    results = []
    errors = []
    total = len(request.usernames)

    for i, username in enumerate(request.usernames):
        try:
            from app.utils.helpers import sanitize_username
            clean_username = sanitize_username(username)

            profile_data = await tiktok_client.get_profile(clean_username)
            if not profile_data:
                errors.append({"username": username, "error": "Could not fetch profile"})
                await manager.send_batch_progress(
                    user_id=str(current_user.id),
                    current=i + 1,
                    total=total,
                    username=clean_username,
                )
                continue

            result = await db.execute(
                select(Profile).where(
                    Profile.tiktok_username == clean_username,
                    Profile.user_id == current_user.id,
                )
            )
            profile = result.scalar_one_or_none()

            if profile:
                profile.followers_count = profile_data.get("followers_count", 0)
                profile.following_count = profile_data.get("following_count", 0)
                profile.likes_count = profile_data.get("likes_count", 0)
                profile.videos_count = profile_data.get("videos_count", 0)
            else:
                profile = Profile(
                    user_id=current_user.id,
                    tiktok_username=clean_username,
                    tiktok_user_id=profile_data.get("user_id"),
                    display_name=profile_data.get("display_name"),
                    bio=profile_data.get("bio"),
                    followers_count=profile_data.get("followers_count", 0),
                    following_count=profile_data.get("following_count", 0),
                    likes_count=profile_data.get("likes_count", 0),
                    videos_count=profile_data.get("videos_count", 0),
                    is_verified=profile_data.get("is_verified", False),
                    is_private=profile_data.get("is_private", False),
                )
                db.add(profile)

            await db.flush()

            analysis_result = ScoringEngine.compute_score(profile_data)

            analysis = Analysis(
                profile_id=profile.id,
                user_id=current_user.id,
                tiktok_username=clean_username,
                overall_score=analysis_result["overall_score"],
                risk_level=analysis_result["risk_level"],
                profile_authenticity_score=analysis_result["component_scores"]["profile_authenticity"],
                engagement_anomaly_score=analysis_result["component_scores"]["engagement_anomaly"],
                content_quality_score=analysis_result["component_scores"]["content_quality"],
                behavioral_signal_score=analysis_result["component_scores"]["behavioral_signal"],
                network_analysis_score=analysis_result["component_scores"]["network_analysis"],
                external_signal_score=analysis_result["component_scores"]["external_signal"],
                flags=analysis_result["flags"],
                details=analysis_result["details"],
                recommendations=analysis_result["recommendations"],
            )
            db.add(analysis)

            profile.risk_score = analysis_result["overall_score"]
            profile.risk_level = analysis_result["risk_level"]

            results.append(ProfileAnalysisResponse(
                profile=profile,
                analysis=analysis_result,
            ))

            await manager.send_batch_progress(
                user_id=str(current_user.id),
                current=i + 1,
                total=total,
                username=clean_username,
            )
            await manager.send_analysis_complete(
                user_id=str(current_user.id),
                username=clean_username,
                risk_score=analysis_result["overall_score"],
                risk_level=analysis_result["risk_level"],
            )
        except Exception as e:
            errors.append({"username": username, "error": str(e)})
            await manager.send_batch_progress(
                user_id=str(current_user.id),
                current=i + 1,
                total=total,
                username=username,
            )

    await db.commit()

    for r in results:
        await db.refresh(r.profile)

    return {"results": results, "errors": errors}


@router.get("/stats/summary")
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    total = await db.execute(
        select(func.count(Profile.id)).where(Profile.user_id == current_user.id)
    )
    total_count = total.scalar()

    high_risk = await db.execute(
        select(func.count(Profile.id)).where(
            Profile.user_id == current_user.id,
            Profile.risk_level.in_(["high", "critical"]),
        )
    )
    high_risk_count = high_risk.scalar()

    avg_score = await db.execute(
        select(func.avg(Profile.risk_score)).where(Profile.user_id == current_user.id)
    )
    avg = avg_score.scalar() or 0

    return {
        "total_profiles": total_count,
        "high_risk_profiles": high_risk_count,
        "average_risk_score": round(avg, 2),
        "safe_profiles": total_count - high_risk_count,
    }
