from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.core.database import get_db
from app.core.redis import redis_client

router = APIRouter(tags=["Health & Status"])

@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "healthy"
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"unhealthy: {str(e)}"

    redis_status = "healthy" if redis_client.ping() else "degraded (in-memory mode)"

    return {
        "status": "online",
        "service": "Feature Flag Management & Governance API",
        "database": db_status,
        "redis": redis_status
    }
