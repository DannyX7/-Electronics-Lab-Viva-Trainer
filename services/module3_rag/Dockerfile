FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    RAG_DATA_DIR=/app/data/manuals \
    MODULE3_ARTIFACTS_DIR=/app/artifacts

RUN pip install --no-cache-dir \
    fastapi==0.115.6 \
    "uvicorn[standard]==0.32.1" \
    pydantic==2.10.3 \
    PyJWT==2.10.1 \
    python-dotenv==1.0.1 \
    chromadb==0.5.23 \
    google-genai==1.2.0 \
    && pip install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    torch==2.5.1+cpu \
    && pip install --no-cache-dir \
    "sentence-transformers>=3.3,<4.0"

# Pre-download embedding model so container starts fast and reliably
RUN python3 -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

COPY shared /app/shared
COPY data/manuals /app/data/manuals
COPY services/module3_rag/artifacts /app/artifacts
COPY services/module3_rag/app /app/app

EXPOSE 8004
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8004"]
