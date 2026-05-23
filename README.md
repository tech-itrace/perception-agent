# Perception Management Agent

Analyses Reddit comments about **Sam Altman**, scores his public perception
across three dimensions (reputation, trust, influence), then ranks four AI
influencers by how well they can mitigate his weakest perception areas.

---

## Project structure

```
perception-agent/
├── config.py          # All constants and .env loading
├── ingestion.py       # Module 1 — Reddit data collection via PRAW
├── scoring.py         # Module 2 — Claude-powered comment scoring
├── matching.py        # Module 3 — Influencer fit scoring and ranking
├── main.py            # Module 4 — Orchestration and terminal report
├── requirements.txt
├── .env.example
└── output/            # Auto-created; stores cached JSON results
```

---

## Setup

### 1. Python environment

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Data source: Hacker News (no API key required)

Comments are fetched from the public [Algolia HN Search API](https://hn.algolia.com/api).
No account or credentials are needed for ingestion — run `python main.py` to start immediately.

### 3. Anthropic API key

Get your key at <https://console.anthropic.com/>

### 4. Create your .env file

```bash
cp .env.example .env
```

Open `.env` and fill in your Anthropic key:

```
ANTHROPIC_API_KEY=your_anthropic_key
```

---

## Running

```bash
python main.py
```

The first run fetches live Hacker News data and calls Claude for scoring — this
takes several minutes depending on comment volume and API latency.

**Subsequent runs** load cached JSON from `output/` automatically, so only
new API calls (e.g. the ranking recommendation briefs) are made.

---

## Output

### Terminal report

```
════════════════════════════════════════════════════════════════════════
  SECTION 1 — SAM ALTMAN PERCEPTION REPORT
════════════════════════════════════════════════════════════════════════

  Theme: Ai Safety  ⚠  WEAK
  Comments: 87  |  Confidence: HIGH
    Reputation  [████████░░░░░░░░░░░░░░░░░░░░░░] -28.4
    Trust       [████████░░░░░░░░░░░░░░░░░░░░░░]  27.1
    Influence   [████████████████████░░░░░░░░░░]  68.3

════════════════════════════════════════════════════════════════════════
  SECTION 2 — INFLUENCER RECOMMENDATIONS
════════════════════════════════════════════════════════════════════════

  #1  Andrej Karpathy
      Fit score:       142.0
      Strongest theme: Ai Safety
      Brief:           Karpathy's high trust scores in AI safety make him
                       the strongest choice to counterbalance Altman's
                       credibility deficit in that area.
```

### JSON files in `output/`

| File | Contents |
|---|---|
| `sam_altman_comments.json` | Raw fetched comments |
| `sam_altman_scores.json` | Aggregated theme scores |
| `<influencer>_comments.json` | Raw comments per influencer |
| `<influencer>_scores.json` | Aggregated scores per influencer |
| `rankings_results.json` | Final ranked influencer list |

---

## Configuration

All tuneable parameters live in `config.py`:

| Constant | Default | Purpose |
|---|---|---|
| `TARGET_PERSON` | `"Sam Altman"` | Person to analyse |
| `INFLUENCERS` | list of 4 names | Candidates to score |
| `SUBREDDITS` | list of 7 subs | Where to search |
| `COMMENT_LIMIT_TARGET` | `200` | Max comments for target |
| `COMMENT_LIMIT_INFLUENCER` | `100` | Max per influencer |
| `SCORING_BATCH_SIZE` | `20` | Comments per Claude call |

---

## Clearing the cache

Delete files in `output/` to force a fresh fetch + re-score:

```bash
rm output/*.json
python main.py
```
