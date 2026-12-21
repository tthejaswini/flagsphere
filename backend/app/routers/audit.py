from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.core.database import get_db
from app.models.models import AuditLog
from app.schemas.schemas import AuditLogResponse

router = APIRouter(prefix="/audit-logs", tags=["Governance & Audit"])

@router.get("", response_model=List[AuditLogResponse])
def get_audit_logs(
    actor: Optional[str] = Query(None, description="Filter by actor name"),
    flag_key: Optional[str] = Query(None, description="Filter by flag key"),
    date_from: Optional[str] = Query(None, description="Filter from this date (YYYY-MM-DD)"),
    date_to: Optional[str] = Query(None, description="Filter to this date (YYYY-MM-DD)"),
    limit: int = Query(200, ge=1, le=500),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)

    if actor:
        query = query.filter(AuditLog.actor.ilike(f"%{actor}%"))
    if flag_key:
        query = query.filter(AuditLog.flag_key == flag_key)
    if date_from:
        try:
            dt_from = datetime.strptime(date_from, "%Y-%m-%d")
            query = query.filter(AuditLog.timestamp >= dt_from)
        except ValueError:
            pass
    if date_to:
        try:
            # Include the full end day up to 23:59:59
            dt_to = datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            query = query.filter(AuditLog.timestamp <= dt_to)
        except ValueError:
            pass

    return query.order_by(AuditLog.timestamp.desc()).limit(limit).all()
