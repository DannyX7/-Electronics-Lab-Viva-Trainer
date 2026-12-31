"""Run Module 1 (Multimodal Viva & Circuit Studio API) standalone on http://127.0.0.1:8002"""

import sys
from pathlib import Path

SERVICE_DIR = Path(__file__).resolve().parent
REPO_ROOT = SERVICE_DIR.parents[1]
sys.path.insert(0, str(REPO_ROOT))
sys.path.insert(0, str(SERVICE_DIR))

from dotenv import load_dotenv
load_dotenv(REPO_ROOT / ".env")

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8002, reload=False)
