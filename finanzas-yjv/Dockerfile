FROM node:24-bookworm-slim AS assets
WORKDIR /build
COPY package*.json ./
RUN npm ci
COPY main.js reports.js logic.mjs ./
RUN npm run build

FROM python:3.12-slim-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-spa && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 10001 --create-home nexo && mkdir /data && chown nexo:nexo /data
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py maintenance.py banking.py ./
COPY static static
COPY --from=assets /build/static/dist static/dist
ENV DATA_DIR=/data
USER nexo
CMD ["gunicorn","--bind","0.0.0.0:8000","--workers","2","--threads","3","--timeout","150","app:app"]
