"""Run Module 4 (Offline Answer Evaluator API) standalone on http://127.0.0.1:8005"""

import os
import sys
from pathlib import Path

SERVICE_DIR = Path(__file__).resolve().parent
REPO_ROOT = SERVICE_DIR.parents[1]
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(SERVICE_DIR))

os.environ.setdefault("MODULE4_ARTIFACTS_DIR", str(SERVICE_DIR / "artifacts"))
os.environ.setdefault("OFFLINE_BASE_MODEL", "google/flan-t5-small")

from dotenv import load_dotenv
load_dotenv(REPO_ROOT / ".env")

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8005, reload=False)
