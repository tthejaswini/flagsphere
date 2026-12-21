import datetime
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.core.redis import redis_client
from app.models.models import EvaluationAnalytics

def record_evaluation_metric(flag_key: str, environment_key: str):
    """
    Increments evaluation counter in Redis per flag, environment, and hourly time bucket.
    """
    now = datetime.datetime.utcnow()
    time_bucket = now.strftime("%Y-%m-%d-%H")
    redis_key = f"eval_counter:{flag_key}:{environment_key}:{time_bucket}"
    redis_client.incrby(redis_key, 1)

def flush_redis_analytics_to_db(db: Session) -> int:
    """
    Flushes all hourly Redis counters to the PostgreSQL evaluation_analytics table.
    """
    keys = redis_client.keys("eval_counter:*")
    flushed_count = 0
    for key in keys:
        parts = key.split(":")
        if len(parts) == 4:
            _, flag_key, env_key, time_bucket = parts
            count_str = redis_client.get(key)
            if count_str:
                count = int(count_str)
                record = db.query(EvaluationAnalytics).filter(
                    EvaluationAnalytics.flag_key == flag_key,
                    EvaluationAnalytics.environment_key == env_key,
                    EvaluationAnalytics.time_bucket == time_bucket
                ).first()

                if record:
                    record.eval_count += count
                else:
                    record = EvaluationAnalytics(
                        flag_key=flag_key,
                        environment_key=env_key,
                        time_bucket=time_bucket,
                        eval_count=count
                    )
                    db.add(record)
                
                db.commit()
                # Clear flushed key from Redis or reset counter
                redis_client.delete(key)
                flushed_count += count
    return flushed_count
