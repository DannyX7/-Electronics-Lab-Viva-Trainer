"""Run Module 3 (Lab Manuals & Datasheets RAG API) standalone on http://127.0.0.1:8004"""

import os
import sys
from pathlib import Path

SERVICE_DIR = Path(__file__).resolve().parent
REPO_ROOT = SERVICE_DIR.parents[1]
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(SERVICE_DIR))

os.environ.setdefault("CHROMA_MODE", "local")
os.environ.setdefault("CHROMA_PERSIST_DIR", str(SERVICE_DIR / "artifacts" / "chroma_db"))
os.environ.setdefault("RAG_DATA_DIR", str(REPO_ROOT / "data" / "manuals"))
os.environ.setdefault("MODULE3_ARTIFACTS_DIR", str(SERVICE_DIR / "artifacts"))

from dotenv import load_dotenv
load_dotenv(REPO_ROOT / ".env")

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8004, reload=False)
