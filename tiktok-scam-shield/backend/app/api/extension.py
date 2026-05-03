from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.models import Profile, Analysis
from app.services.tiktok_api import tiktok_client
from app.core.scoring import ScoringEngine
from app.api.deps import get_current_user
from app.models.models import User

router = APIRouter()


class SyncRequest(BaseModel):
    blocked_users: List[str]


class CheckResponse(BaseModel):
    username: str
    is_blocked: bool
    risk_score: float
    risk_level: str


class SyncResponse(BaseModel):
    success: bool
    synced_count: int


@router.get("/check/{username}", response_model=CheckResponse)
async def check_profile(
    username: str,
    db: AsyncSession = Depends(get_db),
):
    clean_username = username.lower().lstrip("@")

    result = await db.execute(
        select(Profile).where(Profile.tiktok_username == clean_username)
    )
    profile = result.scalar_one_or_none()

    if profile:
        return CheckResponse(
            username=clean_username,
            is_blocked=profile.risk_level in ("blocked", "critical"),
            risk_score=profile.risk_score,
            risk_level=profile.risk_level,
        )

    return CheckResponse(
        username=clean_username,
        is_blocked=False,
        risk_score=0.0,
        risk_level="unknown",
    )


@router.post("/sync", response_model=SyncResponse)
async def sync_blocked_users(
    request: SyncRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    synced = 0
    for username in request.blocked_users:
        clean_username = username.lower().lstrip("@")

        result = await db.execute(
            select(Profile).where(
                Profile.tiktok_username == clean_username,
                Profile.user_id == current_user.id,
            )
        )
        profile = result.scalar_one_or_none()

        if profile:
            if profile.risk_level != "blocked":
                profile.risk_level = "blocked"
                synced += 1
        else:
            profile = Profile(
                user_id=current_user.id,
                tiktok_username=clean_username,
                risk_level="blocked",
                risk_score=100.0,
            )
            db.add(profile)
            synced += 1

    await db.commit()

    return SyncResponse(success=True, synced_count=synced)
