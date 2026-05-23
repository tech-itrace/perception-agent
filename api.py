"""
FastAPI backend — demo mode reads cached /output JSON, live mode runs full pipeline.
"""

import asyncio
import json
import os
from pathlib import Path
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

# ── Config ────────────────────────────────────────────────────────────────────

DEMO_MODE = True
OUTPUT_DIR = Path(__file__).parent / "output"

app = FastAPI(title="Perception Engine API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Helpers ───────────────────────────────────────────────────────────────────

def _load(filename: str) -> Any:
    path = OUTPUT_DIR / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Cached file not found: {filename}")
    with open(path, encoding="utf-8") as f:
        return json.load(f)


INFLUENCER_SLUG = {
    "yann_lecun": "Yann LeCun",
    "demis_hassabis": "Demis Hassabis",
    "andrej_karpathy": "Andrej Karpathy",
    "jensen_huang": "Jensen Huang",
}

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/demo/summary")
def demo_summary() -> Dict[str, Any]:
    person_scores = _load("sam_altman_scores.json")
    rankings = _load("rankings_results.json")
    comments = _load("sam_altman_comments.json")

    weak_count = sum(
        1 for s in person_scores.values()
        if s["trust"] < 40 or s["reputation"] < -20
    )

    return {
        "person": "Sam Altman",
        "total_comments": len(comments),
        "total_themes": len(person_scores),
        "weak_theme_count": weak_count,
        "person_scores": person_scores,
        "influencer_rankings": rankings,
    }


@app.get("/demo/influencer/{name}")
def demo_influencer(name: str) -> Dict[str, Any]:
    if name not in INFLUENCER_SLUG:
        raise HTTPException(status_code=404, detail=f"Unknown influencer: {name}")

    display_name = INFLUENCER_SLUG[name]
    scores = _load(f"{name}_scores.json")
    comments = _load(f"{name}_comments.json")

    return {
        "name": display_name,
        "theme_scores": scores,
        "comment_count": len(comments),
    }


@app.get("/demo/status/stream")
async def demo_stream():
    async def event_generator():
        steps = [
            (0.5,  {"step": 1, "label": "Fetching HN comments",
                    "detail": "Scanning r/MachineLearning, r/artificial, r/OpenAI...", "count": 0}),
            (1.0,  {"step": 1, "detail": "87 comments fetched", "count": 87}),
            (1.8,  {"step": 1, "detail": "200 comments fetched", "count": 200, "done": True}),
            (2.3,  {"step": 2, "label": "Scoring perception",
                    "detail": "Batch 1 of 10 — analysing tone and trust signals"}),
            (3.0,  {"step": 2, "detail": "Batch 4 of 10"}),
            (3.8,  {"step": 2, "detail": "Batch 8 of 10"}),
            (4.4,  {"step": 2, "detail": "Batch 10 of 10 complete", "done": True}),
            (4.8,  {"step": 3, "label": "Identifying weak themes",
                    "detail": "AI governance · VC practices · regulatory conflicts"}),
            (5.4,  {"step": 3, "detail": "50 weak themes identified", "done": True}),
            (5.8,  {"step": 4, "label": "Scoring influencers",
                    "detail": "Scoring Yann LeCun..."}),
            (6.6,  {"step": 4, "detail": "Scoring Demis Hassabis..."}),
            (7.2,  {"step": 4, "detail": "Scoring Andrej Karpathy..."}),
            (7.8,  {"step": 4, "detail": "Scoring Jensen Huang...", "done": True}),
            (8.2,  {"step": 5, "label": "Calculating fit scores",
                    "detail": "Matching influencer themes to weak areas..."}),
            (9.0,  {"step": 5, "detail": "Rankings: LeCun 62.5 · Huang 10.0 · ...",
                    "done": True}),
            (9.4,  {"step": 6, "label": "Generating recommendation briefs",
                    "detail": "Writing strategic summaries..."}),
            (10.2, {"step": 6, "detail": "All briefs complete", "done": True}),
            (10.5, {"complete": True}),
        ]

        prev = 0.0
        for t, payload in steps:
            await asyncio.sleep(t - prev)
            prev = t
            yield f"data: {json.dumps(payload)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )
