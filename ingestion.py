"""
Module 1 — Hacker News ingestion
Fetches comments and stories mentioning a person via the Algolia HN Search API.
No API key required.
"""

import logging
import time
from dataclasses import dataclass, asdict
from typing import Any, Dict, List, Tuple

import requests

from config import HN_BASE_URL, HN_MIN_COMMENT_LENGTH, HN_MAX_PAGES

logger = logging.getLogger(__name__)

_SESSION = requests.Session()
_SESSION.headers.update({"User-Agent": "perception-agent/1.0"})


@dataclass
class Comment:
    text: str
    upvote_score: int
    subreddit: str       # holds story_title for HN context
    created_utc: float

    def to_dict(self) -> dict:
        return asdict(self)


def _get(endpoint: str, params: Dict[str, Any]) -> Dict[str, Any]:
    url = f"{HN_BASE_URL}/{endpoint}"
    for attempt in range(3):
        try:
            resp = _SESSION.get(url, params=params, timeout=10)
            resp.raise_for_status()
            return resp.json()
        except requests.HTTPError as e:
            logger.warning("HTTP error (attempt %d): %s", attempt + 1, e)
            time.sleep(1 + attempt)
        except requests.RequestException as e:
            logger.warning("Request error (attempt %d): %s", attempt + 1, e)
            time.sleep(1 + attempt)
    return {}


def _fetch_comments_page(query: str, page: int) -> Tuple[List[Comment], int]:
    """Fetch one page of HN comments; returns (comments, total_pages)."""
    data = _get("search", {"query": query, "tags": "comment", "hitsPerPage": 100, "page": page})
    hits = data.get("hits", [])
    nb_pages = data.get("nbPages", 1)
    comments: List[Comment] = []

    for hit in hits:
        text = hit.get("comment_text") or ""
        if not text or text == "[deleted]":
            continue
        if len(text) < HN_MIN_COMMENT_LENGTH:
            continue
        points = hit.get("points") or 1
        if points < 0:
            continue
        story_title = hit.get("story_title") or hit.get("story_url") or "HN comment"
        comments.append(
            Comment(
                text=text,
                upvote_score=max(int(points), 1),
                subreddit=story_title,
                created_utc=float(hit.get("created_at_i") or 0),
            )
        )

    return comments, nb_pages


def _fetch_stories(query: str, limit: int) -> List[Dict[str, Any]]:
    """Fetch HN stories mentioning the query; returned as media_signal list."""
    data = _get("search", {"query": query, "tags": "story", "hitsPerPage": min(limit, 50)})
    signals = []
    for hit in data.get("hits", []):
        title = hit.get("title") or ""
        url = hit.get("url") or hit.get("story_url") or ""
        if title:
            signals.append({"title": title, "url": url, "points": hit.get("points") or 0})
    return signals


def fetch_comments(person_name: str, limit: int = 200) -> List[Comment]:
    """
    Fetch HN comments mentioning person_name across up to HN_MAX_PAGES pages.

    Args:
        person_name: Name to search for.
        limit: Maximum total comments to return.

    Returns:
        List of Comment objects sorted by upvote_score descending.
    """
    comments: List[Comment] = []

    for page in range(HN_MAX_PAGES):
        if len(comments) >= limit:
            break
        logger.info("Fetching HN comments for '%s' — page %d", person_name, page)
        page_comments, nb_pages = _fetch_comments_page(person_name, page)
        comments.extend(page_comments)

        if page + 1 >= nb_pages:
            break
        time.sleep(0.5)

    # Deduplicate by text content
    seen: set = set()
    unique: List[Comment] = []
    for c in comments:
        key = c.text[:100]
        if key not in seen:
            seen.add(key)
            unique.append(c)

    unique.sort(key=lambda c: c.upvote_score, reverse=True)
    result = unique[:limit]
    logger.info("Fetched %d comments for '%s'", len(result), person_name)
    return result
