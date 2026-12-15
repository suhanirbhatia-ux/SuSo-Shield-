# SuSo Shield backend

This directory contains the backend only. The frontend is supplied separately by a collaborator.

## Phase 1

The API scaffold, frozen Pydantic schemas, CORS configuration, standard error envelopes, health endpoint, temporary mock response, and normalized email parser are in place. Parser functions are in `app/modules/email_parser.py`; tests are in `tests/`. The mock endpoint is `GET /api/dev/mock-analysis` and must be removed in Phase 7.

From this directory, install `requirements.txt` and run:

```powershell
uvicorn app.main:app --reload --port 8000
```

The health check is `GET /api/health`. Remaining backend routes and analysis modules will be implemented in later phases.
# Report retention

Completed analysis results are stored locally on the server for 24 hours by default, then deleted. Set `ANALYSIS_RETENTION_HOURS` to an integer from 1 to 720 to change the retention period, and `ANALYSIS_DB_PATH` to change the SQLite file path. If persistent storage is unavailable, results remain in memory for the current process and are lost when it restarts. The local database contains sensitive report data; restrict access to the backend host.
