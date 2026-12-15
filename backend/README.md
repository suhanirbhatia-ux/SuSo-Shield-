# SuSo Shield backend

This directory contains the backend only. The frontend is supplied separately by a collaborator.

## Phase 1

The API scaffold, frozen Pydantic schemas, CORS configuration, standard error envelopes, health endpoint, temporary mock response, and normalized email parser are in place. Parser functions are in `app/modules/email_parser.py`; tests are in `tests/`. The mock endpoint is `GET /api/dev/mock-analysis` and must be removed in Phase 7.

From this directory, install `requirements.txt` and run:

```powershell
uvicorn app.main:app --reload --port 8000
```

The health check is `GET /api/health`. Remaining backend routes and analysis modules will be implemented in later phases.
