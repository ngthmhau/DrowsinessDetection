import os
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / "backend" / ".env")

MODEL_PATH = Path(os.getenv("SLEEPALERT_MODEL_PATH", PROJECT_ROOT / "models" / "best02.pt"))
MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "http://localhost:19006",
    "http://127.0.0.1:19006",
]
ALLOWED_ORIGIN_REGEX = (
    r"^https?://(?:localhost|127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|"
    r"172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?::\d+)?$"
)
MONGODB_URI = os.getenv("MONGODB_URI", "").strip()
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "sleepalert").strip()
SLEEPALERT_JWT_SECRET = os.getenv("SLEEPALERT_JWT_SECRET", "").strip()
SLEEPALERT_TOKEN_EXPIRES_MINUTES = int(os.getenv("SLEEPALERT_TOKEN_EXPIRES_MINUTES", "10080"))
GEOAPIFY_API_KEY = os.getenv("GEOAPIFY_API_KEY", "").strip()
