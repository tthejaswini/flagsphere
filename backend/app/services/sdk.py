import requests
import logging
import threading
import time
from typing import Any, Optional, Dict

logger = logging.getLogger("FeatureFlagClient")

class FeatureFlagClient:
    """
    Lightweight Python SDK for consuming applications (FastAPI, Django, Flask).
    Maintains a local in-memory cache and periodic background sync with the Evaluation API.
    """
    def __init__(self, api_base_url: str = "http://localhost:8000", environment: str = "production", refresh_interval: int = 30):
        self.api_base_url = api_base_url.rstrip('/')
        self.environment = environment
        self.refresh_interval = refresh_interval
        self._local_cache: Dict[str, Any] = {}
        self._lock = threading.Lock()
        self._running = False
        self._thread: Optional[threading.Thread] = None

    def start_auto_refresh(self):
        """Starts background periodic refresh thread."""
        self._running = True
        self._thread = threading.Thread(target=self._refresh_loop, daemon=True)
        self._thread.start()
        logger.info(f"FeatureFlagClient auto-refresh started (interval: {self.refresh_interval}s).")

    def stop_auto_refresh(self):
        """Stops background thread."""
        self._running = False

    def _refresh_loop(self):
        while self._running:
            try:
                self.preload_flags()
            except Exception as e:
                logger.warning(f"Error refreshing feature flags: {e}")
            time.sleep(self.refresh_interval)

    def preload_flags(self):
        """Fetches all flags from backend and caches locally."""
        try:
            res = requests.get(f"{self.api_base_url}/flags", timeout=3.0)
            if res.status_code == 200:
                flags = res.json()
                with self._lock:
                    for flag in flags:
                        self._local_cache[flag['key']] = flag['default_value']
        except Exception as e:
            logger.warning(f"Failed to preload flags from server: {e}")

    def evaluate(self, flag_key: str, user_id: Optional[str] = None, groups: Optional[list] = None, fallback: Any = False) -> Any:
        """
        Evaluates a feature flag via POST /evaluate. Falls back to local in-memory cache on failure.
        """
        payload = {
            "flag_key": flag_key,
            "environment": self.environment,
            "user_context": {
                "user_id": user_id,
                "groups": groups or []
            }
        }
        try:
            res = requests.post(f"{self.api_base_url}/evaluate", json=payload, timeout=2.0)
            if res.status_code == 200:
                data = res.json()
                val = data.get("value")
                with self._lock:
                    self._local_cache[flag_key] = val
                return val
        except Exception as e:
            logger.warning(f"Evaluation API unreachable ({e}). Returning local cached value.")

        # Fallback to local memory cache
        with self._lock:
            return self._local_cache.get(flag_key, fallback)

    def is_enabled(self, flag_key: str, user_id: Optional[str] = None, groups: Optional[list] = None) -> bool:
        """Convenience method returning boolean flag state."""
        res = self.evaluate(flag_key, user_id=user_id, groups=groups, fallback=False)
        return bool(res)
