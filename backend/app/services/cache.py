import json
import logging
from typing import Optional, Any, Dict
from app.core.redis import redis_client

logger = logging.getLogger("cache_service")

CACHE_TTL_SECONDS = 300  # 5 minutes default TTL

def generate_cache_key(flag_key: str, environment_key: str, user_id: Optional[str] = None) -> str:
    user_str = user_id if user_id else "anonymous"
    return f"eval_cache:{flag_key}:{environment_key}:{user_str}"

def get_cached_evaluation(flag_key: str, environment_key: str, user_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
    key = generate_cache_key(flag_key, environment_key, user_id)
    cached_val = redis_client.get(key)
    if cached_val:
        try:
            return json.loads(cached_val)
        except Exception:
            return None
    return None

def set_cached_evaluation(
    flag_key: str,
    environment_key: str,
    user_id: Optional[str],
    response_data: Dict[str, Any],
    ttl: int = CACHE_TTL_SECONDS
) -> bool:
    key = generate_cache_key(flag_key, environment_key, user_id)
    return redis_client.set(key, json.dumps(response_data), ex=ttl)

def invalidate_flag_cache(flag_key: str) -> int:
    """
    Invalidates all Redis cache entries for a given flag across all environments and users.
    """
    pattern = f"eval_cache:{flag_key}:*"
    deleted_count = redis_client.delete_pattern(pattern)
    logger.info(f"Invalidated {deleted_count} cache entries for flag '{flag_key}'.")
    return deleted_count
