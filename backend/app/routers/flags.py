from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime

from app.core.database import get_db
from app.core.auth import get_current_user
from app.models.models import Flag, FlagVersion, TargetingRule, AuditLog
from app.schemas.schemas import FlagCreate, FlagUpdate, FlagResponse
from app.services.audit import record_audit
from app.services.cache import invalidate_flag_cache

router = APIRouter(prefix="/flags", tags=["Feature Flags"])


# ── Helper: extract actor name from current_user or fallback ──────────────────
def _actor(current_user: Optional[dict]) -> str:
    if current_user:
        return current_user.get("display_name") or current_user.get("username") or "Admin User"
    return "Admin User"


# ── GET all flags ─────────────────────────────────────────────────────────────
@router.get("", response_model=List[FlagResponse])
def list_flags(environment: Optional[str] = None, db: Session = Depends(get_db)):
    return db.query(Flag).all()


# ── GET single flag ───────────────────────────────────────────────────────────
@router.get("/{key}", response_model=FlagResponse)
def get_flag_by_key(key: str, db: Session = Depends(get_db)):
    flag = db.query(Flag).filter(Flag.key == key).first()
    if not flag:
        raise HTTPException(status_code=404, detail=f"Flag with key '{key}' not found.")
    return flag


# ── CREATE flag ───────────────────────────────────────────────────────────────
@router.post("", response_model=FlagResponse, status_code=status.HTTP_201_CREATED)
def create_flag(
    flag_in: FlagCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    existing = db.query(Flag).filter(Flag.key == flag_in.key).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Flag key '{flag_in.key}' already exists.")

    actor = _actor(current_user)

    flag = Flag(
        key=flag_in.key,
        name=flag_in.name,
        type=flag_in.type,
        default_value=flag_in.default_value,
        is_enabled=flag_in.is_enabled,
        description=flag_in.description,
        owner_team=flag_in.owner_team,
        created_at=datetime.datetime.utcnow(),
    )
    db.add(flag)
    db.commit()
    db.refresh(flag)

    # Record Initial Version
    version = FlagVersion(
        flag_id=flag.id,
        version=1,
        configuration_snapshot={
            "key": flag.key,
            "default_value": flag.default_value,
            "is_enabled": flag.is_enabled,
        },
        created_by=actor,
    )
    db.add(version)
    db.commit()

    # Record Audit
    record_audit(
        db,
        action="CREATE_FLAG",
        flag_key=flag.key,
        actor=actor,
        after_state={
            "key": flag.key,
            "name": flag.name,
            "default_value": flag.default_value,
            "is_enabled": flag.is_enabled,
        },
    )

    return flag


# ── UPDATE flag ───────────────────────────────────────────────────────────────
@router.put("/{key}", response_model=FlagResponse)
def update_flag(
    key: str,
    flag_in: FlagUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    flag = db.query(Flag).filter(Flag.key == key).first()
    if not flag:
        raise HTTPException(status_code=404, detail=f"Flag '{key}' not found.")

    actor = _actor(current_user)

    before_state = {
        "name": flag.name,
        "default_value": flag.default_value,
        "is_enabled": flag.is_enabled,
        "description": flag.description,
        "owner_team": flag.owner_team,
    }

    if flag_in.name is not None:
        flag.name = flag_in.name
    if flag_in.default_value is not None:
        flag.default_value = flag_in.default_value
    if flag_in.is_enabled is not None:
        flag.is_enabled = flag_in.is_enabled
    if flag_in.description is not None:
        flag.description = flag_in.description
    if flag_in.owner_team is not None:
        flag.owner_team = flag_in.owner_team

    flag.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(flag)

    # Invalidate Cache
    invalidate_flag_cache(flag.key)

    after_state = {
        "name": flag.name,
        "default_value": flag.default_value,
        "is_enabled": flag.is_enabled,
        "description": flag.description,
        "owner_team": flag.owner_team,
    }
    record_audit(
        db,
        action="UPDATE_FLAG",
        flag_key=flag.key,
        actor=actor,
        before_state=before_state,
        after_state=after_state,
    )

    return flag


# ── TOGGLE flag (enabled ↔ disabled) ─────────────────────────────────────────
@router.post("/{flag_key}/toggle")
def toggle_flag(
    flag_key: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    flag = db.query(Flag).filter(Flag.key == flag_key).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found")

    actor = _actor(current_user)
    old_state = flag.is_enabled
    flag.is_enabled = not flag.is_enabled
    flag.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(flag)

    # Record audit via shared service
    record_audit(
        db,
        action="TOGGLE_FLAG",
        flag_key=flag.key,
        actor=actor,
        before_state={"is_enabled": old_state},
        after_state={"is_enabled": flag.is_enabled},
    )

    return flag


# ── DELETE flag ───────────────────────────────────────────────────────────────
@router.delete("/{key}", status_code=status.HTTP_204_NO_CONTENT)
def delete_flag(
    key: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    flag = db.query(Flag).filter(Flag.key == key).first()
    if not flag:
        raise HTTPException(status_code=404, detail=f"Flag '{key}' not found.")

    actor = _actor(current_user)
    invalidate_flag_cache(flag.key)

    record_audit(
        db,
        action="DELETE_FLAG",
        flag_key=flag.key,
        actor=actor,
        before_state={"key": flag.key, "name": flag.name},
    )

    db.delete(flag)
    db.commit()
    return None
