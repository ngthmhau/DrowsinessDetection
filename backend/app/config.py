import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = Path(os.getenv("SLEEPALERT_MODEL_PATH", PROJECT_ROOT / "models" / "best02.pt"))
MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]
ALLOWED_ORIGIN_REGEX = r"^http://(localhost|127\.0\.0\.1):\d+$"
