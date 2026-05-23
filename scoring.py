"""
Module 2 — Perception scoring engine
Sends batches of comments to Claude and aggregates weighted scores by theme.
"""

import json
import logging
import time
from typing import Any, Dict, List

import anthropic

from config import ANTHROPIC_API_KEY, CLAUDE_MODEL, SCORING_BATCH_SIZE
from ingestion import Comment

logger = logging.getLogger(__name__)

# Schema returned by Claude for each comment in a batch
SCORE_SCHEMA = """
Return a JSON array (no markdown, no extra text). Each element:
{
  "id": <int, same as the input id>,
  "reputation": <int -100 to 100>,
  "trust": <int 0 to 100>,
  "influence": <int 0 to 100>,
  "theme": "<short phrase>"
}
"""


def _build_client() -> anthropic.Anthropic:
    if not ANTHROPIC_API_KEY:
        raise ValueError("Missing ANTHROPIC_API_KEY in .env file.")
    return anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)


def _score_batch(
    client: anthropic.Anthropic,
    person_name: str,
    batch: List[Comment],
    batch_offset: int,
) -> List[Dict[str, Any]]:
    """Score one batch of comments; returns raw scored items from Claude."""
    numbered = "\n".join(
        f"[{batch_offset + i}] {c.text[:600]}" for i, c in enumerate(batch)
    )
    prompt = (
        f"You are an analyst scoring public Reddit comments about {person_name}.\n"
        f"For each numbered comment below score it on reputation, trust, and influence "
        f"toward {person_name}, and identify the main theme being discussed.\n\n"
        f"{SCORE_SCHEMA}\n\n"
        f"Comments:\n{numbered}"
    )

    for attempt in range(3):
        try:
            response = client.messages.create(
                model=CLAUDE_MODEL,
                max_tokens=2048,
                messages=[{"role": "user", "content": prompt}],
            )
            raw = response.content[0].text.strip()
            # Strip possible markdown code fences
            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            return json.loads(raw)
        except json.JSONDecodeError as e:
            logger.warning("JSON parse error on attempt %d: %s", attempt + 1, e)
            time.sleep(1)
        except anthropic.RateLimitError:
            logger.warning("Rate limit hit; sleeping 10 s")
            time.sleep(10)
        except anthropic.APIError as e:
            logger.error("Anthropic API error: %s", e)
            time.sleep(2)

    logger.error("Failed to score batch at offset %d after 3 attempts", batch_offset)
    return []


def _aggregate(
    scored_items: List[Dict[str, Any]],
    comments: List[Comment],
) -> Dict[str, Any]:
    """
    Weighted average of reputation/trust/influence by theme.
    Weight = max(upvote_score, 1) so zero-score comments still count.
    """
    theme_buckets: Dict[str, Dict[str, Any]] = {}

    for item in scored_items:
        idx = item.get("id")
        if idx is None or idx >= len(comments):
            continue
        theme = (item.get("theme") or "general").strip().lower()
        weight = max(comments[idx].upvote_score, 1)

        if theme not in theme_buckets:
            theme_buckets[theme] = {
                "reputation_sum": 0.0,
                "trust_sum": 0.0,
                "influence_sum": 0.0,
                "weight_sum": 0.0,
                "comment_count": 0,
            }
        b = theme_buckets[theme]
        b["reputation_sum"] += item.get("reputation", 0) * weight
        b["trust_sum"] += item.get("trust", 0) * weight
        b["influence_sum"] += item.get("influence", 0) * weight
        b["weight_sum"] += weight
        b["comment_count"] += 1

    result: Dict[str, Any] = {}
    for theme, b in theme_buckets.items():
        w = b["weight_sum"] or 1
        count = b["comment_count"]
        confidence = "low" if count < 30 else ("high" if count > 80 else "medium")
        result[theme] = {
            "reputation": round(b["reputation_sum"] / w, 1),
            "trust": round(b["trust_sum"] / w, 1),
            "influence": round(b["influence_sum"] / w, 1),
            "comment_count": count,
            "confidence": confidence,
        }

    return result


def score_comments(
    comments: List[Comment], person_name: str
) -> Dict[str, Any]:
    """
    Main entry point. Batches comments, calls Claude, aggregates results.

    Returns:
        Dict mapping theme -> { reputation, trust, influence, comment_count, confidence }
    """
    if not comments:
        logger.warning("No comments to score for '%s'", person_name)
        return {}

    client = _build_client()
    all_scored: List[Dict[str, Any]] = []

    for offset in range(0, len(comments), SCORING_BATCH_SIZE):
        batch = comments[offset : offset + SCORING_BATCH_SIZE]
        logger.info(
            "Scoring batch %d-%d for '%s'",
            offset,
            offset + len(batch) - 1,
            person_name,
        )
        items = _score_batch(client, person_name, batch, offset)
        all_scored.extend(items)
        time.sleep(0.5)

    aggregated = _aggregate(all_scored, comments)
    logger.info(
        "Scored %d comments → %d themes for '%s'",
        len(comments),
        len(aggregated),
        person_name,
    )
    return aggregated
