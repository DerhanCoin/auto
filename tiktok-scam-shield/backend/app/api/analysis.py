from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.models.models import Analysis, User
from app.api.deps import get_current_user

router = APIRouter()


class AnalysisResponse(BaseModel):
    id: int
    profile_id: int
    tiktok_username: str
    overall_score: float
    risk_level: str
    flags: list
    recommendations: list
    analyzed_at: str

    class Config:
        from_attributes = True


@router.get("/", response_model=List[AnalysisResponse])
async def list_analyses(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    risk_level: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Analysis).where(Analysis.user_id == current_user.id)
    if risk_level:
        query = query.where(Analysis.risk_level == risk_level)
    query = query.order_by(Analysis.analyzed_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    analyses = result.scalars().all()
    return analyses


@router.get("/{analysis_id}", response_model=AnalysisResponse)
async def get_analysis(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Analysis).where(
            Analysis.id == analysis_id,
            Analysis.user_id == current_user.id,
        )
    )
    analysis = result.scalar_one_or_none()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis
