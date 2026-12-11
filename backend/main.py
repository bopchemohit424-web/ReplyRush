"""HTTP entry point for the ReplyRush mock feedback API."""

import hmac

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from backend.feedback_service import build_mock_feedback
from backend.schemas import FeedbackRequest, FeedbackResponse
from backend.security import FeedbackRateLimitMiddleware, InMemoryRateLimiter
from backend.settings import Settings

MAX_REQUEST_BODY_BYTES = 8 * 1024
FEEDBACK_API_KEY_HEADER = "X-ReplyRush-Dev-Key"


class RequestBodyTooLarge(Exception):
    """Raised when a request exceeds the configured byte limit."""


class RequestBodyLimitMiddleware:
    """Enforce a small body limit for the feedback endpoint."""

    def __init__(self, app: ASGIApp, limit: int) -> None:
        self.app = app
        self.limit = limit

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if not (
            scope["type"] == "http"
            and scope.get("method") == "POST"
            and scope.get("path") == "/api/v1/feedback"
        ):
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        raw_length = headers.get(b"content-length")
        if raw_length:
            try:
                if int(raw_length) > self.limit:
                    await self._too_large(send)
                    return
            except ValueError:
                pass

        bytes_received = 0

        async def limited_receive() -> Message:
            nonlocal bytes_received
            message = await receive()
            if message["type"] == "http.request":
                bytes_received += len(message.get("body", b""))
                if bytes_received > self.limit:
                    raise RequestBodyTooLarge
            return message

        try:
            await self.app(scope, limited_receive, send)
        except RequestBodyTooLarge:
            await self._too_large(send)

    async def _too_large(self, send: Send) -> None:
        response = JSONResponse(
            status_code=413, content={"detail": "Request body too large."}
        )
        await response({"type": "http", "asgi": {"spec_version": "2.0"}}, lambda: None, send)


def create_app(settings: Settings | None = None) -> ASGIApp:
    """Build an API configured for development or a protected deployment."""
    resolved_settings = settings or Settings.from_environment()
    limiter = InMemoryRateLimiter(
        max_requests=resolved_settings.rate_limit_requests,
        window_seconds=resolved_settings.rate_limit_window_seconds,
    )
    api = FastAPI(
        title="ReplyRush Feedback API",
        version="0.2.0",
        debug=False,
        docs_url=None if resolved_settings.is_production else "/docs",
        redoc_url=None,
        openapi_url=None if resolved_settings.is_production else "/openapi.json",
    )

    @api.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        """Return validation details without echoing submitted values."""
        safe_errors = [
            {
                "loc": list(error.get("loc", ())),
                "msg": error.get("msg", "Invalid value."),
                "type": error.get("type", "value_error"),
            }
            for error in exc.errors()
        ]
        return JSONResponse(status_code=422, content={"detail": safe_errors})

    @api.middleware("http")
    async def safe_internal_errors(request: Request, call_next):
        try:
            return await call_next(request)
        except Exception:
            # Do not return or log request contents, exception messages, or secrets.
            return JSONResponse(
                status_code=500, content={"detail": "Internal server error."}
            )

    @api.get("/health")
    def health() -> dict[str, str]:
        return {"status": "working"}

    @api.post("/api/v1/feedback", response_model=FeedbackResponse)
    def feedback(data: FeedbackRequest, request: Request) -> FeedbackResponse:
        expected_key = resolved_settings.feedback_api_key
        if expected_key is not None:
            supplied_key = request.headers.get(FEEDBACK_API_KEY_HEADER, "")
            if not hmac.compare_digest(
                supplied_key.encode("utf-8"), expected_key.encode("utf-8")
            ):
                raise HTTPException(status_code=401, detail="Access denied.")

        return build_mock_feedback(data.reply)

    # Apply throttling before auth/body parsing and size limits before parsing.
    return FeedbackRateLimitMiddleware(
        RequestBodyLimitMiddleware(api, MAX_REQUEST_BODY_BYTES),
        limiter,
    )


app: ASGIApp = create_app()
