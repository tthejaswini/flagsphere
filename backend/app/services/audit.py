import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models.models import AuditLog

def record_audit(
    db: Session,
    action: str,
    flag_key: str,
    actor: str = "Admin User",
    environment_key: Optional[str] = None,
    before_state: Optional[Dict[str, Any]] = None,
    after_state: Optional[Dict[str, Any]] = None
) -> AuditLog:
    """
    Creates a new immutable AuditLog record.
    """
    entry = AuditLog(
        timestamp=datetime.datetime.utcnow(),
        actor=actor,
        action=action,
        flag_key=flag_key,
        environment_key=environment_key,
        before_state=before_state,
        after_state=after_state
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
