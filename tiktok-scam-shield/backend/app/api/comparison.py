from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.models.models import Profile, Analysis, User
from app.api.deps import get_current_user

router = APIRouter()


class CompareRequest(BaseModel):
    usernames: List[str] = Field(..., min_length=2, max_length=10)


class ProfileCompareData(BaseModel):
    id: int
    tiktok_username: str
    display_name: str | None
    bio: str | None
    followers_count: int
    following_count: int
    likes_count: int
    videos_count: int
    risk_score: float
    risk_level: str
    is_verified: bool
    is_private: bool
    engagement_rate: float
    flags: List[str]
    component_scores: dict
    recommendations: List[str]


@router.post("/compare", response_model=List[ProfileCompareData])
async def compare_profiles(
    request: CompareRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    usernames = [u.strip().lstrip("@") for u in request.usernames]

    results = []
    for username in usernames:
        profile_result = await db.execute(
            select(Profile).where(
                Profile.tiktok_username == username,
                Profile.user_id == current_user.id,
            )
        )
        profile = profile_result.scalar_one_or_none()

        if not profile:
            raise HTTPException(
                status_code=404,
                detail=f"Profile '{username}' not found. Analyze it first.",
            )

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

        total_interactions = profile.likes_count or 0
        avg_views = (profile.followers_count or 1) * 0.1
        engagement_rate = round(
            (total_interactions / max(profile.videos_count, 1)) / max(profile.followers_count, 1) * 100, 2
        ) if profile.followers_count > 0 else 0.0

        component_scores = {}
        flags = []
        recommendations = []
        if analysis:
            component_scores = {
                "profile_authenticity": analysis.profile_authenticity_score or 0,
                "engagement_anomaly": analysis.engagement_anomaly_score or 0,
                "content_quality": analysis.content_quality_score or 0,
                "behavioral_signal": analysis.behavioral_signal_score or 0,
                "network_analysis": analysis.network_analysis_score or 0,
                "external_signal": analysis.external_signal_score or 0,
            }
            flags = analysis.flags or []
            recommendations = analysis.recommendations or []

        results.append(
            ProfileCompareData(
                id=profile.id,
                tiktok_username=profile.tiktok_username,
                display_name=profile.display_name,
                bio=profile.bio,
                followers_count=profile.followers_count,
                following_count=profile.following_count,
                likes_count=profile.likes_count,
                videos_count=profile.videos_count,
                risk_score=profile.risk_score,
                risk_level=profile.risk_level,
                is_verified=profile.is_verified,
                is_private=profile.is_private,
                engagement_rate=engagement_rate,
                flags=flags,
                component_scores=component_scores,
                recommendations=recommendations,
            )
        )

    return results
