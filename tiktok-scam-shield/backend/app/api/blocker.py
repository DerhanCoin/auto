from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator
from typing import List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.models import Profile
from app.services.blocker import blocker_client

router = APIRouter()


class BlockUserRequest(BaseModel):
    username: str

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        v = v.strip().lstrip("@")
        if not v:
            raise ValueError("Username cannot be empty")
        if len(v) > 100:
            raise ValueError("Username too long (max 100 characters)")
        if not v.replace(".", "").replace("_", "").isalnum():
            raise ValueError("Username contains invalid characters")
        return v


class BlockUsersRequest(BaseModel):
    usernames: List[str]

    @field_validator("usernames")
    @classmethod
    def validate_usernames(cls, v: List[str]) -> List[str]:
        if len(v) > 50:
            raise ValueError("Maximum 50 usernames per batch")
        cleaned = []
        for u in v:
            u = u.strip().lstrip("@")
            if u and len(u) <= 100 and u.replace(".", "").replace("_", "").isalnum():
                cleaned.append(u)
        return cleaned


class ReportLiveRequest(BaseModel):
    username: str
    reason: str = "misinformation"

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        v = v.strip().lstrip("@")
        if not v:
            raise ValueError("Username cannot be empty")
        if len(v) > 100:
            raise ValueError("Username too long (max 100 characters)")
        return v

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, v: str) -> str:
        valid_reasons = ["misinformation", "harassment", "spam", "dangerous", "scam", "fake", "other"]
        if v not in valid_reasons:
            raise ValueError(f"Invalid reason. Must be one of: {', '.join(valid_reasons)}")
        return v


class MassReportRequest(BaseModel):
    usernames: List[str]
    reason: str = "misinformation"

    @field_validator("usernames")
    @classmethod
    def validate_usernames(cls, v: List[str]) -> List[str]:
        if len(v) > 50:
            raise ValueError("Maximum 50 usernames per batch")
        cleaned = []
        for u in v:
            u = u.strip().lstrip("@")
            if u and len(u) <= 100:
                cleaned.append(u)
        return cleaned

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, v: str) -> str:
        valid_reasons = ["misinformation", "harassment", "spam", "dangerous", "scam", "fake", "other"]
        if v not in valid_reasons:
            raise ValueError(f"Invalid reason. Must be one of: {', '.join(valid_reasons)}")
        return v


class LoginRequest(BaseModel):
    session_id: str

    @field_validator("session_id")
    @classmethod
    def validate_session_id(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Session ID cannot be empty")
        if len(v) < 10:
            raise ValueError("Session ID appears to be too short")
        return v


class BlockResponse(BaseModel):
    username: str
    success: bool
    message: str


class LoginResponse(BaseModel):
    success: bool
    message: str


class StatusResponse(BaseModel):
    logged_in: bool


@router.post("/login", response_model=LoginResponse)
async def tiktok_login(request: LoginRequest):
    success = await blocker_client.login(request.session_id)
    return LoginResponse(
        success=success,
        message="Login successful" if success else "Login failed. Check your session_id."
    )


@router.get("/status", response_model=StatusResponse)
async def tiktok_status():
    return StatusResponse(
        logged_in=blocker_client.session_id is not None
    )


@router.post("/block", response_model=BlockResponse)
async def block_user(
    request: BlockUserRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Profile).where(Profile.tiktok_username == request.username)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found in database")
    
    try:
        success = await blocker_client.block_user(request.username)
        
        return BlockResponse(
            username=request.username,
            success=success,
            message=f"User @{request.username} {'blocked' if success else 'failed to block'}"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/block/batch")
async def block_users_batch(
    request: BlockUsersRequest,
    db: AsyncSession = Depends(get_db)
):
    results = []
    
    for username in request.usernames:
        result = await db.execute(
            select(Profile).where(Profile.tiktok_username == username)
        )
        profile = result.scalar_one_or_none()
        
        if profile:
            try:
                success = await blocker_client.block_user(username)
                results.append({
                    "username": username,
                    "success": success,
                    "message": f"{'Blocked' if success else 'Failed to block'} @{username}"
                })
            except Exception as e:
                results.append({
                    "username": username,
                    "success": False,
                    "message": f"Error: {str(e)}"
                })
    
    return {"results": results}


@router.post("/report-live", response_model=BlockResponse)
async def report_live_stream(
    request: ReportLiveRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Profile).where(Profile.tiktok_username == request.username)
    )
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found in database")
    
    try:
        success = await blocker_client.report_live_stream(request.username, request.reason)
        
        return BlockResponse(
            username=request.username,
            success=success,
            message=f"Live stream @{request.username} {'reported' if success else 'not live or failed to report'}"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/report-live/batch")
async def mass_report_live_streams(
    request: MassReportRequest,
    db: AsyncSession = Depends(get_db)
):
    results = []
    
    for username in request.usernames:
        result = await db.execute(
            select(Profile).where(Profile.tiktok_username == username)
        )
        profile = result.scalar_one_or_none()
        
        if profile:
            try:
                success = await blocker_client.report_live_stream(username, request.reason)
                results.append({
                    "username": username,
                    "success": success,
                    "message": f"{'Reported' if success else 'Not live or failed'} @{username}"
                })
            except Exception as e:
                results.append({
                    "username": username,
                    "success": False,
                    "message": f"Error: {str(e)}"
                })
    
    return {"results": results}
