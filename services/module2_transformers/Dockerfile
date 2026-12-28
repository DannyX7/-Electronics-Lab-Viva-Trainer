FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    MODULE2_ARTIFACTS_DIR=/app/artifacts

RUN pip install --no-cache-dir \
    fastapi==0.115.6 \
    "uvicorn[standard]==0.32.1" \
    pydantic==2.10.3 \
    PyJWT==2.10.1 \
    python-dotenv==1.0.1 \
    numpy==2.1.3 \
    && pip install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    torch==2.5.1+cpu

COPY shared /app/shared
COPY services/module2_transformers/train/models.py /app/models.py
COPY services/module2_transformers/artifacts /app/artifacts
COPY services/module2_transformers/app /app/app

EXPOSE 8003
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8003"]
