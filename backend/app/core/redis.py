import redis
import json
import logging
from typing import Optional, Any
from app.core.config import settings

logger = logging.getLogger("redis_service")

class MockRedis:
    """In-memory fallback when live Redis instance is unreachable."""
    def __init__(self):
        self._store = {}

    def get(self, name: str) -> Optional[str]:
        return self._store.get(name)

    def set(self, name: str, value: Any, ex: Optional[int] = None) -> bool:
        self._store[name] = str(value)
        return True

    def delete(self, *names: str) -> int:
        count = 0
        for name in names:
            if name in self._store:
                del self._store[name]
                count += 1
        return count

    def incrby(self, name: str, amount: int = 1) -> int:
        val = int(self._store.get(name, 0)) + amount
        self._store[name] = str(val)
        return val

    def keys(self, pattern: str = "*") -> list[str]:
        import fnmatch
        return fnmatch.filter(list(self._store.keys()), pattern)

    def ping(self) -> bool:
        return True


class RedisClient:
    def __init__(self):
        self.client = None
        self.is_connected = False
        self._connect()

    def _connect(self):
        if not settings.REDIS_ENABLED:
            self.client = MockRedis()
            self.is_connected = False
            return
        try:
            r = redis.Redis(
                host=settings.REDIS_HOST,
                port=settings.REDIS_PORT,
                db=settings.REDIS_DB,
                password=settings.REDIS_PASSWORD,
                decode_responses=True,
                socket_timeout=1.0
            )
            r.ping()
            self.client = r
            self.is_connected = True
            logger.info("Successfully connected to Redis server.")
        except Exception as e:
            logger.warning(f"Redis connection unavailable ({e}). Using in-memory fallback cache.")
            self.client = MockRedis()
            self.is_connected = False

    def get(self, key: str) -> Optional[str]:
        try:
            return self.client.get(key)
        except Exception:
            return None

    def set(self, key: str, value: Any, ex: Optional[int] = None) -> bool:
        try:
            if isinstance(value, (dict, list)):
                value = json.dumps(value)
            return bool(self.client.set(key, str(value), ex=ex))
        except Exception:
            return False

    def delete(self, *keys: str) -> int:
        try:
            return int(self.client.delete(*keys))
        except Exception:
            return 0

    def delete_pattern(self, pattern: str) -> int:
        try:
            matching_keys = self.client.keys(pattern)
            if matching_keys:
                return int(self.client.delete(*matching_keys))
            return 0
        except Exception:
            return 0

    def keys(self, pattern: str = "*") -> list:
        try:
            return list(self.client.keys(pattern))
        except Exception:
            return []

    def incrby(self, key: str, amount: int = 1) -> int:
        try:
            return int(self.client.incrby(key, amount))
        except Exception:
            return 0

    def ping(self) -> bool:
        try:
            return bool(self.client.ping())
        except Exception:
            return False

redis_client = RedisClient()
