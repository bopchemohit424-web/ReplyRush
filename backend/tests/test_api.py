"""API contract and input validation regression tests."""

import pytest
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_health_check() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "working"}


def test_valid_reply_returns_structured_non_ai_feedback() -> None:
    response = client.post(
        "/api/v1/feedback", json={"reply": "I hear your point, and I see it differently."}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "I hear your point, and I see it differently."
    assert body["feedback_mode"] == "mock_rule_based"
    assert body["ai_generated"] is False
    assert body["reply_word_count"] == 9
    assert body["reply_length"] == "medium"
    assert body["strengths"]
    assert body["improvement"]
    assert body["example_reply"]
    assert "not AI-generated" in body["feedback"]


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"reply": ""},
        {"reply": " \t\n "},
        {"reply": 42},
        {"reply": True},
        {"reply": None},
        {"reply": ["hello"]},
        {"reply": "x" * 1001},
        {"reply": "hello", "unexpected": "field"},
    ],
)
def test_invalid_reply_payload_is_rejected_without_echoing_input(payload: object) -> None:
    response = client.post("/api/v1/feedback", json=payload)
    assert response.status_code == 422
    errors = response.json()["detail"]
    assert all("input" not in error for error in errors)


def test_oversized_request_body_is_rejected() -> None:
    response = client.post(
        "/api/v1/feedback",
        content=b'{"reply":"' + (b"x" * 9000) + b'"}',
        headers={"content-type": "application/json"},
    )
    assert response.status_code == 413
    assert response.json() == {"detail": "Request body too large."}
