FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

RUN pip install --no-cache-dir \
    fastapi==0.115.6 \
    "uvicorn[standard]==0.32.1" \
    pydantic==2.10.3 \
    python-multipart==0.0.19 \
    google-genai==1.2.0 \
    PyJWT==2.10.1 \
    pymongo==4.10.1 \
    python-dotenv==1.0.1

COPY shared /app/shared
COPY services/module1_multimodal/app /app/app

EXPOSE 8002
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8002"]
