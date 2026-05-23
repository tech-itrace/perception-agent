import os
from dotenv import load_dotenv

load_dotenv()

# Anthropic
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
CLAUDE_MODEL = "claude-sonnet-4-20250514"

# Target person
TARGET_PERSON = "Sam Altman"

# Influencer candidates
INFLUENCERS = [
    "Yann LeCun",
    "Demis Hassabis",
    "Andrej Karpathy",
    "Jensen Huang",
]

# Hacker News ingestion
HN_BASE_URL = "https://hn.algolia.com/api/v1"
HN_COMMENT_LIMIT = 100
HN_MAX_PAGES = 3
HN_MIN_COMMENT_LENGTH = 30

# Comment ingestion limits
COMMENT_LIMIT_TARGET = 200      # comments to fetch for target person
COMMENT_LIMIT_INFLUENCER = 100  # comments to fetch per influencer

# Scoring batches
SCORING_BATCH_SIZE = 20

# Output paths
OUTPUT_DIR = "output"
