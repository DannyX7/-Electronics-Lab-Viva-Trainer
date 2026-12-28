FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

RUN pip install --no-cache-dir \
    fastapi==0.115.6 \
    "uvicorn[standard]==0.32.1" \
    "pydantic[email]==2.10.3" \
    pymongo==4.10.1 \
    PyJWT==2.10.1 \
    argon2-cffi==23.1.0 \
    python-dotenv==1.0.1

COPY shared /app/shared
COPY services/auth/app /app/app

EXPOSE 8001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
