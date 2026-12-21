"""A small in-memory rate limiter: at most `limit` requests per `window` seconds for each client address.

It lives in one process, which is right for a single small server. Behind several servers you would
keep the counts in Redis instead.
"""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status


def client_ip(request: Request) -> str:
    # Render and Cloudflare put the real visitor address first in X-Forwarded-For.
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def rate_limit(name: str, limit: int, window: int = 60):
    hits: dict = defaultdict(deque)

    def dependency(request: Request):
        now = time.monotonic()
        q = hits[client_ip(request)]
        while q and now - q[0] > window:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many requests. Please wait a minute and try again.",
                headers={"Retry-After": str(window)},
            )
        q.append(now)
        if len(hits) > 5000:                      # forget idle clients so memory stays bounded
            for ip in [k for k, v in hits.items() if not v or now - v[-1] > window]:
                hits.pop(ip, None)

    return dependency
