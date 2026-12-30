FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    MODULE4_ARTIFACTS_DIR=/app/artifacts \
    OFFLINE_BASE_MODEL=google/flan-t5-small

RUN pip install --no-cache-dir \
    fastapi==0.115.6 \
    "uvicorn[standard]==0.32.1" \
    pydantic==2.10.3 \
    PyJWT==2.10.1 \
    python-dotenv==1.0.1 \
    numpy==2.1.3 \
    sentencepiece==0.2.0 \
    && pip install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    torch==2.5.1+cpu \
    && pip install --no-cache-dir \
    "transformers>=4.46,<5.0" \
    "peft>=0.13,<0.15"

# Pre-download open-source base model at image build time, then enforce offline runtime
RUN python3 -c "from transformers import AutoTokenizer, AutoModelForSeq2SeqLM; AutoTokenizer.from_pretrained('google/flan-t5-small'); AutoModelForSeq2SeqLM.from_pretrained('google/flan-t5-small')"

ENV TRANSFORMERS_OFFLINE=1 \
    HF_HUB_OFFLINE=1

COPY shared /app/shared
COPY services/module4_finetuned/artifacts /app/artifacts
COPY services/module4_finetuned/app /app/app

EXPOSE 8005
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8005"]
