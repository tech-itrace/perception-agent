"""
Module 4 — Runner and output
Orchestrates ingestion → scoring → matching and prints a terminal report.
Caches raw results in /output so re-runs skip expensive API calls.
"""

import json
import logging
import os
import sys
from datetime import datetime
from typing import Any, Dict, List

from config import (
    COMMENT_LIMIT_INFLUENCER,
    COMMENT_LIMIT_TARGET,
    INFLUENCERS,
    OUTPUT_DIR,
    TARGET_PERSON,
)
from ingestion import Comment, fetch_comments
from matching import rank_influencers
from scoring import score_comments

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-7s  %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)

os.makedirs(OUTPUT_DIR, exist_ok=True)

# ── helpers ──────────────────────────────────────────────────────────────────

def _cache_path(name: str, kind: str) -> str:
    safe = name.lower().replace(" ", "_")
    return os.path.join(OUTPUT_DIR, f"{safe}_{kind}.json")


def _save_json(path: str, data: Any) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    logger.info("Saved → %s", path)


def _load_json(path: str) -> Any | None:
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    return None


def _get_comments(person: str, limit: int) -> List[Comment]:
    cache = _cache_path(person, "comments")
    cached = _load_json(cache)
    if cached:
        logger.info("Loaded %d cached comments for '%s'", len(cached), person)
        return [Comment(**c) for c in cached]
    comments = fetch_comments(person, limit)
    _save_json(cache, [c.to_dict() for c in comments])
    return comments


def _get_scores(person: str, comments: List[Comment]) -> Dict[str, Any]:
    cache = _cache_path(person, "scores")
    cached = _load_json(cache)
    if cached:
        logger.info("Loaded cached scores for '%s'", person)
        return cached
    scores = score_comments(comments, person)
    _save_json(cache, scores)
    return scores


# ── ASCII report helpers ─────────────────────────────────────────────────────

BAR_WIDTH = 30


def _bar(value: float, lo: float, hi: float) -> str:
    """Render a value as an ASCII progress bar."""
    pct = (value - lo) / (hi - lo) if hi != lo else 0
    pct = max(0.0, min(1.0, pct))
    filled = round(pct * BAR_WIDTH)
    return "[" + "█" * filled + "░" * (BAR_WIDTH - filled) + f"] {value:+.1f}"


def _rep_bar(v: float) -> str:
    return _bar(v, -100, 100)


def _pct_bar(v: float) -> str:
    return _bar(v, 0, 100)


def _weak_marker(scores: Dict[str, Any]) -> str:
    if scores["trust"] < 40 or scores["reputation"] < -20:
        return " ⚠  WEAK"
    return ""


def _section_line(char: str = "─", width: int = 72) -> str:
    return char * width


def print_target_report(person: str, scores: Dict[str, Any]) -> None:
    print()
    print(_section_line("═"))
    print(f"  SECTION 1 — {person.upper()} PERCEPTION REPORT  (source: Hacker News)")
    print(f"  Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
    print(_section_line("═"))

    if not scores:
        print("  No scored themes found.")
        return

    sorted_themes = sorted(scores.items(), key=lambda x: x[1]["comment_count"], reverse=True)

    for theme, s in sorted_themes:
        weak = _weak_marker(s)
        conf = s["confidence"].upper()
        count = s["comment_count"]
        print()
        print(f"  Theme: {theme.title()}{weak}")
        print(f"  Comments: {count}  |  Confidence: {conf}")
        print(f"    Reputation  {_rep_bar(s['reputation'])}")
        print(f"    Trust       {_pct_bar(s['trust'])}")
        print(f"    Influence   {_pct_bar(s['influence'])}")

    print()
    print(_section_line())


def print_influencer_report(rankings: List[Dict[str, Any]]) -> None:
    print()
    print(_section_line("═"))
    print("  SECTION 2 — INFLUENCER RECOMMENDATIONS")
    print(_section_line("═"))

    for rank, r in enumerate(rankings, 1):
        risk_txt = "  ⚑  RISK FLAG: possible affiliation" if r["risk_flag"] else ""
        print()
        print(f"  #{rank}  {r['name']}{risk_txt}")
        print(f"      Fit score:       {r['overall_fit_score']:.1f}")
        print(f"      Strongest theme: {r['strongest_theme'].title()}")
        print(f"      Brief:           {r['recommendation_brief']}")

    print()
    print(_section_line("═"))


# ── orchestration ─────────────────────────────────────────────────────────────

def run() -> None:
    print(_section_line("═"))
    print("  PERCEPTION MANAGEMENT AGENT  —  starting")
    print(_section_line("═"))

    # ── Step 1: ingest & score target person ──────────────────────────────────
    print(f"\n[1/3] Ingesting comments for target: {TARGET_PERSON}")
    target_comments = _get_comments(TARGET_PERSON, COMMENT_LIMIT_TARGET)
    if not target_comments:
        print(f"  ERROR: No comments found for '{TARGET_PERSON}'. Check your network connection.")
        sys.exit(1)
    print(f"      → {len(target_comments)} Hacker News comments loaded")

    print(f"\n[2/3] Scoring {TARGET_PERSON} comments with Claude…")
    target_scores = _get_scores(TARGET_PERSON, target_comments)

    # ── Step 2: ingest & score each influencer ────────────────────────────────
    influencer_scores_map: Dict[str, Dict[str, Any]] = {}
    print(f"\n[3/3] Ingesting & scoring influencers…")

    for name in INFLUENCERS:
        comments = _get_comments(name, COMMENT_LIMIT_INFLUENCER)
        print(f"  → {name}  ({len(comments)} HN comments)")
        if not comments:
            logger.warning("No comments found for influencer '%s', skipping.", name)
            influencer_scores_map[name] = {}
            continue
        scores = _get_scores(name, comments)
        influencer_scores_map[name] = scores

    # ── Step 3: match influencers to weak themes ──────────────────────────────
    rankings = rank_influencers(TARGET_PERSON, target_scores, influencer_scores_map)
    _save_json(_cache_path("rankings", "results"), rankings)

    # ── Step 4: print report ──────────────────────────────────────────────────
    print_target_report(TARGET_PERSON, target_scores)
    print_influencer_report(rankings)


if __name__ == "__main__":
    run()
