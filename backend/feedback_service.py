"""Deterministic mock feedback rules; no model or external service is used."""

from backend.schemas import FeedbackResponse


def build_mock_feedback(reply: str) -> FeedbackResponse:
    """Create transparent length-based coaching guidance for API scaffolding."""
    words = reply.split()
    word_count = len(words)
    if word_count <= 3:
        length = "short"
        strengths = ["You responded directly instead of leaving the prompt blank."]
        improvement = (
            "Add one clear point that explains your meaning; a very short reply "
            "may be hard for another person to understand."
        )
    elif word_count <= 35:
        length = "medium"
        strengths = ["Your reply gives enough context to start a conversation."]
        improvement = (
            "For a stronger response, make your main point explicit and connect "
            "it to the situation you are practicing."
        )
    else:
        length = "long"
        strengths = ["You took time to explain your thinking."]
        improvement = (
            "Consider trimming repeated details so the main point is easier to follow."
        )

    return FeedbackResponse(
        reply=reply,
        feedback=(
            "Mock rule-based practice feedback only. It checks basic reply length; "
            "it is not AI-generated and does not interpret scenario meaning."
        ),
        feedback_mode="mock_rule_based",
        ai_generated=False,
        reply_word_count=word_count,
        reply_length=length,
        strengths=strengths,
        improvement=improvement,
        example_reply="I understand your point. Here is what I think, and why.",
    )
