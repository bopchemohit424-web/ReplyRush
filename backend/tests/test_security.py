"""Production-mode, API-key, and rate-limit regression tests."""

import logging

import pytest
from fastapi.testclient import TestClient

from backend.main import FEEDBACK_API_KEY_HEADER, create_app
from backend.security import InMemoryRateLimiter
from backend.settings import Settings

TEST_KEY = "development-only-test-key-0123456789abcdef"


def make_settings(
    *,
    environment: str = "development",
    api_key: str | None = None,
    rate_limit_requests: int = 20,
    rate_limit_window_seconds: int = 60,
) -> Settings:
    return Settings(
        environment=environment,
        feedback_api_key=api_key,
        rate_limit_requests=rate_limit_requests,
        rate_limit_window_seconds=rate_limit_window_seconds,
    )


def test_production_requires_a_long_access_key() -> None:
    with pytest.raises(RuntimeError, match="required in production"):
        Settings.from_environment({"REPLYRUSH_ENV": "production"})
    with pytest.raises(RuntimeError, match="at least 32 characters"):
        Settings.from_environment(
            {
                "REPLYRUSH_ENV": "production",
                "REPLYRUSH_FEEDBACK_API_KEY": "short",
            }
        )


def test_production_disables_docs_and_requires_the_access_key() -> None:
    app = create_app(make_settings(environment="production", api_key=TEST_KEY))
    with TestClient(app) as client:
        assert client.get("/docs").status_code == 404
        assert client.get("/openapi.json").status_code == 404
        assert client.get("/health").status_code == 200

        response = client.post("/api/v1/feedback", json={"reply": "A valid reply."})
        assert response.status_code == 401
        assert response.json() == {"detail": "Access denied."}
        assert TEST_KEY not in response.text

        authorized = client.post(
            "/api/v1/feedback",
            json={"reply": "A valid reply."},
            headers={FEEDBACK_API_KEY_HEADER: TEST_KEY},
        )
        assert authorized.status_code == 200


def test_invalid_access_key_does_not_leak_secret() -> None:
    app = create_app(make_settings(api_key=TEST_KEY))
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/feedback",
            json={"reply": "A valid reply."},
            headers={FEEDBACK_API_KEY_HEADER: "wrong-secret"},
        )
    assert response.status_code == 401
    assert TEST_KEY not in response.text
    assert "wrong-secret" not in response.text


def test_feedback_rate_limit_returns_retry_after() -> None:
    app = create_app(make_settings(rate_limit_requests=2, rate_limit_window_seconds=60))
    with TestClient(app) as client:
        for _ in range(2):
            response = client.post("/api/v1/feedback", json={"reply": "Hi there."})
            assert response.status_code == 200

        limited = client.post("/api/v1/feedback", json={"reply": "Another reply."})
        assert limited.status_code == 429
        assert limited.headers["retry-after"]
        assert limited.json() == {
            "detail": "Too many feedback requests. Try again later."
        }

        # Health remains available so a platform health check isn't throttled.
        assert client.get("/health").status_code == 200


def test_rate_limit_applies_before_payload_validation() -> None:
    app = create_app(make_settings(rate_limit_requests=1))
    with TestClient(app) as client:
        invalid = client.post("/api/v1/feedback", json={})
        assert invalid.status_code == 422
        throttled = client.post(
            "/api/v1/feedback", json={"reply": "This request should be throttled."}
        )
    assert throttled.status_code == 429


def test_global_limiter_storage_is_bounded_by_configured_quota() -> None:
    limiter = InMemoryRateLimiter(max_requests=2, window_seconds=60)
    assert limiter.check() is None
    assert limiter.check() is None
    assert limiter.check() is not None
    assert limiter.check() is not None
    assert len(limiter._requests) == 2


def test_untrusted_forwarded_ip_headers_cannot_bypass_global_limit() -> None:
    app = create_app(make_settings(rate_limit_requests=1))
    with TestClient(app) as client:
        allowed = client.post(
            "/api/v1/feedback",
            json={"reply": "First."},
            headers={"X-Forwarded-For": "198.51.100.10, 192.0.2.1"},
        )
        assert allowed.status_code == 200

        for header_name, value in (
            ("X-Forwarded-For", "203.0.113.99"),
            ("X-Real-IP", "203.0.113.100"),
            ("CF-Connecting-IP", "203.0.113.101"),
            ("X-Forwarded-For", "198.51.100.11, 192.0.2.2"),
        ):
            limited = client.post(
                "/api/v1/feedback",
                json={"reply": "A different forwarded address cannot reset the quota."},
                headers={header_name: value},
            )
            assert limited.status_code == 429


def test_unexpected_errors_return_generic_message_without_logging_reply(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    def fail_with_sensitive_text(reply: str):
        raise RuntimeError("private reply content")

    monkeypatch.setattr("backend.main.build_mock_feedback", fail_with_sensitive_text)
    app = create_app()
    with caplog.at_level(logging.ERROR), TestClient(
        app, raise_server_exceptions=False
    ) as client:
        response = client.post(
            "/api/v1/feedback", json={"reply": "private reply content"}
        )

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal server error."}
    assert "private reply content" not in caplog.text
