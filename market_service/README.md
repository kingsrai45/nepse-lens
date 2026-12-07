# NEPSE Lens market service

Use Python 3.12. Install requirements.txt and run `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1` from this directory. One worker shares one in-memory cache across all routes. Use one replica or introduce a shared cache before horizontal scaling. Set MARKET_API_ORIGIN on the frontend host to the deployed HTTPS origin.

The upstream SDKs run in time-bounded subprocesses. Live requests share one refresh lock, including failures. All data endpoints share a 45-second snapshot. The secondary SDK explicitly disables TLS certificate verification, which weakens source authentication. No customer data is sent to either feed.

Run snapshot.py with the historical GitHub repository's data directory to rebuild the dated fallback. Stock turnover remains null when the source provides only share volume. Prices in practice mode use unadjusted quotes. Snapshot practice excludes fees and corporate actions.
