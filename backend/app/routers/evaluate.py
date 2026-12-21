import time
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.schemas import EvaluationRequest, EvaluationResponse
from app.services.evaluation import evaluate_flag
from app.services.cache import get_cached_evaluation, set_cached_evaluation
from app.services.analytics import record_evaluation_metric

router = APIRouter(prefix="/evaluate", tags=["Flag Evaluation API"])

@router.post("", response_model=EvaluationResponse)
def evaluate_feature_flag(req: EvaluationRequest, db: Session = Depends(get_db)):
    start_time = time.perf_counter()

    user_id = req.user_context.user_id if req.user_context else None

    # 1. Check Redis Cache
    cached_result = get_cached_evaluation(req.flag_key, req.environment, user_id)
    if cached_result:
        eval_time_ms = round((time.perf_counter() - start_time) * 1000, 3)
        record_evaluation_metric(req.flag_key, req.environment)
        return EvaluationResponse(
            flag_key=req.flag_key,
            environment=req.environment,
            value=cached_result.get("value"),
            is_enabled=cached_result.get("is_enabled", True),
            reason=cached_result.get("reason", "CACHED_HIT"),
            eval_time_ms=eval_time_ms,
            cached=True
        )

    # 2. Run Core Evaluation Engine
    value, is_enabled, reason = evaluate_flag(
        db,
        flag_key=req.flag_key,
        environment_key=req.environment,
        user_context=req.user_context
    )

    eval_time_ms = round((time.perf_counter() - start_time) * 1000, 3)

    response_payload = {
        "value": value,
        "is_enabled": is_enabled,
        "reason": reason
    }

    # 3. Cache Evaluation Result
    set_cached_evaluation(req.flag_key, req.environment, user_id, response_payload)

    # 4. Record Evaluation Analytics Metric
    record_evaluation_metric(req.flag_key, req.environment)

    return EvaluationResponse(
        flag_key=req.flag_key,
        environment=req.environment,
        value=value,
        is_enabled=is_enabled,
        reason=reason,
        eval_time_ms=eval_time_ms,
        cached=False
    )
