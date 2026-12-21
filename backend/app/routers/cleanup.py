from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import datetime
from app.core.database import get_db
from app.models.models import Flag
from app.schemas.schemas import CleanupSuggestion
from app.services.cleanup import get_stale_flag_suggestions

router = APIRouter(prefix="/cleanup", tags=["Technical Debt & Cleanup Tooling"])

@router.get("/suggestions", response_model=List[CleanupSuggestion])
def list_cleanup_suggestions(db: Session = Depends(get_db)):
    return get_stale_flag_suggestions(db)

@router.post("/review/{flag_id}")
def mark_flag_reviewed(flag_id: int, db: Session = Depends(get_db)):
    flag = db.query(Flag).filter(Flag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found.")

    flag.is_reviewed = True
    flag.reviewed_at = datetime.datetime.utcnow()
    db.commit()
    return {"flag_id": flag.id, "key": flag.key, "is_reviewed": True}
