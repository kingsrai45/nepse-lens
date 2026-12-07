FROM node:22-bookworm-slim AS frontend
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY app app
COPY lib lib
COPY data data
COPY market_service/snapshot.json market_service/snapshot.json
COPY next.config.mjs ./
RUN npm run build

FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 ca-certificates tzdata && rm -rf /var/lib/apt/lists/*
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY market_service/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY --from=frontend /app/.next/standalone ./
COPY --from=frontend /app/.next/static ./.next/static
COPY public public
COPY market_service market_service
COPY start.py start.py
ENV PORT=10000 NEXT_TELEMETRY_DISABLED=1 PYTHONDONTWRITEBYTECODE=1
RUN useradd --create-home appuser && mkdir -p .next/cache && chown -R appuser:appuser .next
USER appuser
EXPOSE 10000
CMD ["python","start.py"]
