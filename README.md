# Deploy NEPSE Lens

This ZIP contains the mobile-friendly research dashboard, all market and research endpoints, the English/Nepali explanations, practice portfolio, price charts and dated GitHub fallbacks. One Docker web service runs both Next.js and the Python FastAPI backend. The frontend connects to the backend internally. No API keys or separate backend URL are required.

## Render

1. Extract this ZIP. Create a GitHub repository and upload the **contents** of the extracted folder. The repository root should contain `render.yaml`, `Dockerfile`, `package.json`, `app/`, and `market_service/`. Keep the data and public directories.
2. In Render, select **New → Blueprint**, connect the repository, and apply the blueprint. It requests one free Docker web service. If the service name is already taken, change the name in render.yaml before applying.
3. Open the URL shown by Render. Check `/api/health` for `{"ok":true}`. Then open `/api/market-status` and `/api/live-index`. The date, source, and fallback fields show which data you received. Health checks verify that both application processes are running. They do not certify exchange availability.

## Local Docker

From the folder containing the Dockerfile:

    docker build -t nepse-lens .
    docker run --rm -p 10000:10000 nepse-lens

Open http://localhost:10000. The first build downloads pinned frontend and Python dependencies. External HTTPS access is needed to fetch upstream data.

## Reading freshness

The market service first tries nepse-data-api, then nepse-scraper. The scraper fallback uses verify_ssl=False as requested. All market endpoints share one 45-second in-memory cache per instance. Keep a single instance for this cache design. During the configured Monday–Friday 10:30–15:05 Nepal window the app checks exchange status and refreshes live quotes when open. Unknown or unavailable feeds show dated data. The index can also refresh from the latest GitHub daily close. Company and sector snapshots can carry earlier dates. A cold start, an exchange outage or a lack of source coverage can extend delays.

Practice holdings use browser local storage and virtual NPR. A deployment at a new hostname starts with a fresh practice portfolio. Educational research only.
