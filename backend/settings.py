"""Environment-based backend configuration with production fail-closed checks."""

import os
from dataclasses import dataclass
from typing import Mapping


@dataclass(frozen=True)
class Settings:
    environment: str
    feedback_api_key: str | None
    rate_limit_requests: int
    rate_limit_window_seconds: int

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @classmethod
    def from_environment(cls, environ: Mapping[str, str] | None = None) -> "Settings":
        values = os.environ if environ is None else environ
        environment = values.get("REPLYRUSH_ENV", "development").strip().lower()
        if environment not in {"development", "production"}:
            raise RuntimeError("REPLYRUSH_ENV must be development or production.")

        raw_key = values.get("REPLYRUSH_FEEDBACK_API_KEY")
        api_key = raw_key.strip() if raw_key is not None else None
        if api_key == "":
            raise RuntimeError("REPLYRUSH_FEEDBACK_API_KEY must not be empty.")
        if environment == "production" and api_key is None:
            raise RuntimeError(
                "REPLYRUSH_FEEDBACK_API_KEY is required in production."
            )
        if api_key is not None and len(api_key) < 32:
            raise RuntimeError(
                "REPLYRUSH_FEEDBACK_API_KEY must contain at least 32 characters."
            )

        rate_limit_requests = _read_positive_int(
            values.get("REPLYRUSH_RATE_LIMIT_REQUESTS", "20"),
            "REPLYRUSH_RATE_LIMIT_REQUESTS",
            maximum=1000,
        )
        rate_limit_window_seconds = _read_positive_int(
            values.get("REPLYRUSH_RATE_LIMIT_WINDOW_SECONDS", "60"),
            "REPLYRUSH_RATE_LIMIT_WINDOW_SECONDS",
            maximum=3600,
        )

        return cls(
            environment=environment,
            feedback_api_key=api_key,
            rate_limit_requests=rate_limit_requests,
            rate_limit_window_seconds=rate_limit_window_seconds,
        )


def _read_positive_int(value: str, name: str, maximum: int) -> int:
    try:
        parsed = int(value)
    except ValueError as error:
        raise RuntimeError(f"{name} must be an integer.") from error
    if parsed < 1 or parsed > maximum:
        raise RuntimeError(f"{name} must be between 1 and {maximum}.")
    return parsed
