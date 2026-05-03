"""Admin API endpoints for database management."""
import os
from pathlib import Path
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from loguru import logger

from app.api.deps import require_admin
from app.models.models import User

router = APIRouter()

BACKUP_DIR = Path(__file__).parent.parent.parent / "backups"
BACKUP_DIR.mkdir(exist_ok=True)


def get_db_path() -> Path:
    from app.config.settings import get_settings
    settings = get_settings()
    db_url = settings.DATABASE_URL
    if db_url.startswith("sqlite"):
        path = db_url.split("///")[-1]
        return Path(path).resolve()
    raise ValueError(f"Unsupported database URL: {db_url}")


class BackupResponse(BaseModel):
    success: bool
    backup_path: str
    message: str


class BackupListItem(BaseModel):
    filename: str
    size_bytes: int
    created_at: str


class BackupListResponse(BaseModel):
    backups: list[BackupListItem]


class RestoreRequest(BaseModel):
    filename: str


@router.post("/backup", response_model=BackupResponse)
async def create_backup(admin: User = Depends(require_admin)):
    import shutil

    db_path = get_db_path()
    if not db_path.exists():
        raise HTTPException(status_code=404, detail="Database file not found")

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"scam_shield_{timestamp}.db"
    backup_path = BACKUP_DIR / backup_filename

    try:
        shutil.copy2(str(db_path), str(backup_path))
        logger.info(f"Database backup created by admin @{admin.username}: {backup_filename}")
        return BackupResponse(
            success=True,
            backup_path=str(backup_path),
            message=f"Backup created: {backup_filename}",
        )
    except Exception as e:
        logger.error(f"Backup failed: {e}")
        raise HTTPException(status_code=500, detail=f"Backup failed: {str(e)}")


@router.post("/restore", response_model=BackupResponse)
async def restore_backup(request: RestoreRequest, admin: User = Depends(require_admin)):
    import shutil

    backup_path = BACKUP_DIR / request.filename
    if not backup_path.exists():
        raise HTTPException(status_code=404, detail=f"Backup file not found: {request.filename}")

    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)

    try:
        shutil.copy2(str(backup_path), str(db_path))
        logger.info(f"Database restored by admin @{admin.username} from: {request.filename}")
        return BackupResponse(
            success=True,
            backup_path=str(backup_path),
            message=f"Database restored from: {request.filename}",
        )
    except Exception as e:
        logger.error(f"Restore failed: {e}")
        raise HTTPException(status_code=500, detail=f"Restore failed: {str(e)}")


@router.get("/backups", response_model=BackupListResponse)
async def list_backups(admin: User = Depends(require_admin)):
    if not BACKUP_DIR.exists():
        return BackupListResponse(backups=[])

    backups = []
    for f in sorted(BACKUP_DIR.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
        if f.is_file() and f.suffix in (".db", ".json", ".sqlite"):
            stat = f.stat()
            backups.append(
                BackupListItem(
                    filename=f.name,
                    size_bytes=stat.st_size,
                    created_at=datetime.fromtimestamp(stat.st_mtime).isoformat(),
                )
            )

    return BackupListResponse(backups=backups)


@router.delete("/backups/{filename}")
async def delete_backup(filename: str, admin: User = Depends(require_admin)):
    backup_path = BACKUP_DIR / filename
    if not backup_path.exists():
        raise HTTPException(status_code=404, detail=f"Backup file not found: {filename}")

    try:
        backup_path.unlink()
        logger.info(f"Backup deleted by admin @{admin.username}: {filename}")
        return {"success": True, "message": f"Backup deleted: {filename}"}
    except Exception as e:
        logger.error(f"Delete backup failed: {e}")
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")


class ModelStatusResponse(BaseModel):
    trained: bool
    message: str
    feature_count: int = 0
    n_estimators: int = 0
    features: list = []


class ModelTrainResponse(BaseModel):
    status: str
    samples: int
    train_accuracy: float
    model_path: str


@router.get("/ml-model", response_model=ModelStatusResponse)
async def get_ml_model_status(admin: User = Depends(require_admin)):
    from app.core.ml_classifier import get_model_status, FEATURE_COLUMNS

    status = get_model_status()
    return ModelStatusResponse(
        trained=status.get("trained", False),
        message=status.get("message", ""),
        feature_count=status.get("feature_count", len(FEATURE_COLUMNS)),
        n_estimators=status.get("n_estimators", 0),
        features=status.get("features", FEATURE_COLUMNS),
    )


@router.post("/ml-model/train", response_model=ModelTrainResponse)
async def train_ml_model(admin: User = Depends(require_admin)):
    from app.core.ml_classifier import train_model

    result = train_model()
    logger.info(f"ML model trained by admin @{admin.username}: {result}")
    return ModelTrainResponse(
        status=result["status"],
        samples=result["samples"],
        train_accuracy=result["train_accuracy"],
        model_path=result["model_path"],
    )
