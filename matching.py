"""
Module 3 — Influencer matching engine
Compares influencer perception profiles against the target person's weak themes
and ranks influencers by how well they compensate.
"""

import logging
import time
from typing import Any, Dict, List, Tuple

import anthropic

from config import ANTHROPIC_API_KEY, CLAUDE_MODEL

logger = logging.getLogger(__name__)

# Weak theme thresholds
WEAK_TRUST_THRESHOLD = 40
WEAK_REPUTATION_THRESHOLD = -20

# Fit scoring bonuses / penalties
REPUTATION_BONUS = 10
LOW_CONFIDENCE_PENALTY = 20


def _build_client() -> anthropic.Anthropic:
    if not ANTHROPIC_API_KEY:
        raise ValueError("Missing ANTHROPIC_API_KEY in .env file.")
    return anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)


def _identify_weak_themes(target_scores: Dict[str, Any]) -> List[str]:
    """Return themes where target person scores below trust or reputation thresholds."""
    weak = []
    for theme, scores in target_scores.items():
        if scores["trust"] < WEAK_TRUST_THRESHOLD or scores["reputation"] < WEAK_REPUTATION_THRESHOLD:
            weak.append(theme)
    return weak


def _fit_score_for_influencer(
    influencer_scores: Dict[str, Any],
    weak_themes: List[str],
) -> Tuple[float, str]:
    """
    Calculate total fit score and strongest theme for one influencer.

    Returns:
        (total_fit_score, strongest_theme_name)
    """
    total = 0.0
    best_theme = ""
    best_theme_score = -999.0

    for theme in weak_themes:
        # Find closest matching theme in influencer scores (exact or substring)
        matched = _match_theme(theme, influencer_scores)
        if matched is None:
            continue

        inf_scores = influencer_scores[matched]
        score = inf_scores["trust"]

        if inf_scores["reputation"] > 60:
            score += REPUTATION_BONUS

        if inf_scores["confidence"] == "low":
            score -= LOW_CONFIDENCE_PENALTY

        total += score

        if score > best_theme_score:
            best_theme_score = score
            best_theme = matched

    return total, best_theme


def _match_theme(target_theme: str, influencer_scores: Dict[str, Any]) -> str | None:
    """Exact match first, then substring, then None."""
    if target_theme in influencer_scores:
        return target_theme
    target_lower = target_theme.lower()
    for inf_theme in influencer_scores:
        if target_lower in inf_theme.lower() or inf_theme.lower() in target_lower:
            return inf_theme
    return None


def _detect_risk_flag(
    influencer_name: str,
    target_name: str,
    influencer_scores: Dict[str, Any],
) -> bool:
    """
    Heuristic risk flag: true if influencer and target share many of the same themes
    (proxy for appearing in the same posts frequently).
    Threshold: 60% theme overlap.
    """
    inf_themes = set(influencer_scores.keys())
    # We don't have the target themes here, but the caller will pass them
    # This is resolved in rank_influencers below
    return False  # placeholder; actual logic in rank_influencers


def _generate_recommendation_brief(
    client: anthropic.Anthropic,
    influencer_name: str,
    target_name: str,
    fit_score: float,
    strongest_theme: str,
    weak_themes: List[str],
) -> str:
    """Ask Claude for a one-sentence recommendation brief."""
    weak_str = ", ".join(weak_themes) if weak_themes else "none identified"
    prompt = (
        f"Write exactly one sentence (max 30 words) explaining whether {influencer_name} "
        f"is a good influencer choice to improve {target_name}'s public perception. "
        f"Context: {target_name}'s weak perception themes are [{weak_str}]. "
        f"{influencer_name}'s fit score is {fit_score:.1f} with strongest theme '{strongest_theme}'. "
        f"Be direct and specific."
    )
    for attempt in range(3):
        try:
            response = client.messages.create(
                model=CLAUDE_MODEL,
                max_tokens=80,
                messages=[{"role": "user", "content": prompt}],
            )
            return response.content[0].text.strip()
        except anthropic.RateLimitError:
            logger.warning("Rate limit; sleeping 10 s")
            time.sleep(10)
        except anthropic.APIError as e:
            logger.error("Anthropic API error generating brief: %s", e)
            time.sleep(2)

    return f"{influencer_name} may complement {target_name} in areas of {strongest_theme or 'general perception'}."


def rank_influencers(
    target_name: str,
    target_scores: Dict[str, Any],
    influencer_scores_map: Dict[str, Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Main entry point for matching.

    Args:
        target_name: e.g. "Sam Altman"
        target_scores: theme -> scores dict from scoring.py
        influencer_scores_map: influencer_name -> theme -> scores dict

    Returns:
        List of influencer result dicts ranked by overall_fit_score descending.
    """
    client = _build_client()
    weak_themes = _identify_weak_themes(target_scores)
    logger.info("Weak themes for %s: %s", target_name, weak_themes)

    target_themes = set(target_scores.keys())
    results = []

    for influencer_name, inf_scores in influencer_scores_map.items():
        fit_score, strongest_theme = _fit_score_for_influencer(inf_scores, weak_themes)

        # Risk flag: ≥60% theme overlap with target
        inf_themes = set(inf_scores.keys())
        overlap = len(target_themes & inf_themes) / max(len(target_themes), 1)
        risk_flag = overlap >= 0.6

        brief = _generate_recommendation_brief(
            client,
            influencer_name,
            target_name,
            fit_score,
            strongest_theme,
            weak_themes,
        )
        time.sleep(0.3)

        results.append(
            {
                "name": influencer_name,
                "overall_fit_score": round(fit_score, 1),
                "strongest_theme": strongest_theme or "n/a",
                "recommendation_brief": brief,
                "risk_flag": risk_flag,
            }
        )

    results.sort(key=lambda r: r["overall_fit_score"], reverse=True)
    return results
