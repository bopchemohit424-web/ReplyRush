"""Validated request and response schemas for the mock feedback API."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StrictStr

MAX_REPLY_LENGTH = 1000


class FeedbackRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    reply: StrictStr = Field(
        min_length=1,
        max_length=MAX_REPLY_LENGTH,
        description="The user's practice reply (1 to 1000 characters).",
    )


class FeedbackResponse(BaseModel):
    reply: str
    feedback: str
    feedback_mode: Literal["mock_rule_based"]
    ai_generated: Literal[False]
    reply_word_count: int
    reply_length: Literal["short", "medium", "long"]
    strengths: list[str]
    improvement: str
    example_reply: str
