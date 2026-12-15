# Persistent report storage change record

1. **Problem:** Reports are currently held in process memory and are lost when the backend restarts. A report link should keep working until its result expires.
2. **Proposed internal change:** Add a local SQLite-backed analysis store with bounded retention and an in-memory fallback. Keep the existing API contract unchanged.
3. **Frontend impact:** None. Verified that report download errors are caught in `frontend/src/components/Results.jsx` and shown in its `role="alert"` banner. The API client continues to send the same report request; no response fields change.
4. **Backend files impacted:** Add `backend/app/store.py` and `backend/tests/test_store.py`; update `backend/app/routes/analyze.py`, `backend/app/routes/reports.py`, `backend/app/main.py`, and the relevant backend integration tests and limitation text. Add the short Report retention section to `backend/README.md`. No changes to `backend/app/schemas.py`.
5. **Approval:** Pending: Suhani, Soumay
6. **Contract confirmation:** Specification Sections 2 and 3 remain unchanged. No routes, methods, request or response fields, status values, error envelope, or PDF response details will change.
7. **Re-verification plan:** Run store unit tests for round-trip, restart persistence, expiry, row cap, malformed and unknown IDs, corrupt rows, fallback, concurrency, and privacy. Run API integration and contract regression tests, including PDF download behavior, and the full existing pytest suite including Bible cases T-01 to T-17.

**Rollback:** Delete `backend/data/` and revert the change commit.
