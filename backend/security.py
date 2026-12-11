"""Header-independent process-wide rate limiting for feedback requests."""

import threading
import time
from collections import deque
from collections.abc import Callable

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send


class InMemoryRateLimiter:
    """Global sliding-window limiter with memory bounded by max_requests."""

    def __init__(
        self,
        max_requests: int,
        window_seconds: int,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._clock = clock
        self._requests: deque[float] = deque()
        self._lock = threading.Lock()

    def check(self) -> int | None:
        """Record a request or return retry-after seconds when over limit."""
        now = self._clock()
        cutoff = now - self.window_seconds
        with self._lock:
            while self._requests and self._requests[0] <= cutoff:
                self._requests.popleft()

            if len(self._requests) >= self.max_requests:
                return max(1, int(self._requests[0] + self.window_seconds - now + 0.999))

            self._requests.append(now)
            return None


class FeedbackRateLimitMiddleware:
    """Throttle feedback requests globally, without trusting request headers."""

    def __init__(self, app: ASGIApp, limiter: InMemoryRateLimiter) -> None:
        self.app = app
        self.limiter = limiter

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if not (
            scope["type"] == "http"
            and scope.get("method") == "POST"
            and scope.get("path") == "/api/v1/feedback"
        ):
            await self.app(scope, receive, send)
            return

        retry_after = self.limiter.check()
        if retry_after is not None:
            response = JSONResponse(
                status_code=429,
                content={"detail": "Too many feedback requests. Try again later."},
                headers={"Retry-After": str(retry_after)},
            )
            await response(scope, receive, send)
            return

        await self.app(scope, receive, send)
