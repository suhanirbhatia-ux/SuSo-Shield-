"""Persistent report store unit and integration coverage."""

from concurrent.futures import ThreadPoolExecutor
import sqlite3
from threading import Lock

from fastapi.testclient import TestClient

from app.main import app
from app.schemas import (
    AnalysisResponse,
    AuthResult,
    EmailMetadata,
    HeadersAnalysis,
    RoutingResult,
)
from app.store import AnalysisStore, get_store, set_store


def make_analysis(analysis_id: str = "a1", subject: str = "Store test") -> AnalysisResponse:
    return AnalysisResponse(
        analysis_id=analysis_id,
        created_at="2026-12-16T00:00:00Z",
        email=EmailMetadata(sender="sender@example.test", subject=subject),
        risk_score=0,
        risk_level="LOW",
        summary="No configured phishing indicators were detected.",
        headers=HeadersAnalysis(
            spf=AuthResult(status="NOT_FOUND", source="UNAVAILABLE", details="No SPF result."),
            dkim=AuthResult(status="NOT_FOUND", source="UNAVAILABLE", details="No DKIM result."),
            dmarc=AuthResult(status="NOT_FOUND", source="UNAVAILABLE", details="No DMARC result."),
            routing=RoutingResult(status="NOT_FOUND", details="No routing data."),
        ),
        limitations=["Example limitation."],
    )


def test_store_round_trip_and_expiry(tmp_path) -> None:
    now = [100]
    store = AnalysisStore(tmp_path / "roundtrip.db", time_fn=lambda: now[0], retention_hours=1)
    original = make_analysis()

    store.put(original)

    fetched = store.get(original.analysis_id)
    assert fetched is not None
    assert fetched.model_dump() == original.model_dump()
    now[0] += 3601
    assert store.get(original.analysis_id) is None


def test_restart_simulation_reads_existing_database(tmp_path) -> None:
    path = tmp_path / "restart.db"
    first = AnalysisStore(path=path)
    original = make_analysis("restart123")
    first.put(original)
    del first

    restarted = AnalysisStore(path=path)
    fetched = restarted.get(original.analysis_id)
    assert fetched is not None
    assert fetched.model_dump() == original.model_dump()


def test_row_cap_removes_oldest_first(tmp_path) -> None:
    now = [100]
    store = AnalysisStore(tmp_path / "cap.db", time_fn=lambda: now[0], max_rows=2)
    store.put(make_analysis("first1"))
    now[0] += 1
    store.put(make_analysis("second2"))
    now[0] += 1
    store.put(make_analysis("third3"))

    assert store.count() == 2
    assert store.get("first1") is None
    assert store.get("second2") is not None
    assert store.get("third3") is not None


def test_malformed_ids_return_none_without_query(tmp_path, monkeypatch) -> None:
    store = AnalysisStore(tmp_path / "ids.db")

    def forbidden(*_args, **_kwargs):
        raise AssertionError("malformed ID reached SQLite")

    monkeypatch.setattr(store, "_connect", forbidden)
    for analysis_id in ("", "a" * 65, "quote'", "a/b", "' OR 1=1 --", "雪"):
        assert store.get(analysis_id) is None


def test_corrupt_row_is_removed_and_treated_as_missing(tmp_path) -> None:
    path = tmp_path / "corrupt.db"
    store = AnalysisStore(path)
    with sqlite3.connect(path) as connection:
        connection.execute(
            "INSERT INTO analyses VALUES(?,?,?,?)",
            ("broken1", "{not valid json", 100, 9999999999),
        )

    assert store.get("broken1") is None
    assert store.count() == 0


def test_unavailable_database_falls_back_to_memory(tmp_path) -> None:
    # A regular file in a parent path makes creation of the database impossible.
    blocker = tmp_path / "blocker"
    blocker.write_text("not a directory")
    fallback = AnalysisStore(blocker / "analysis.db")
    assert fallback.mode == "memory"
    fallback.put(make_analysis("memory1"))
    assert fallback.get("memory1") is not None


def test_concurrent_put_and_get_has_no_lost_writes(tmp_path) -> None:
    store = AnalysisStore(tmp_path / "threads.db", max_rows=100)
    responses = [make_analysis(f"thread{i:03d}") for i in range(20)]
    errors = []
    errors_lock = Lock()

    def exercise(response):
        try:
            store.put(response)
            assert store.get(response.analysis_id) is not None
        except Exception as exc:  # collected so every worker can finish
            with errors_lock:
                errors.append(exc)

    with ThreadPoolExecutor(max_workers=20) as pool:
        list(pool.map(exercise, responses))

    assert errors == []
    assert store.count() == 20


def test_api_restart_persistence_and_missing_id_envelope(tmp_path) -> None:
    path = tmp_path / "api-restart.db"
    set_store(AnalysisStore(path))
    try:
        with TestClient(app) as client:
            analyzed = client.post(
                "/api/analyze/text",
                json={"raw_email": "From: sender@example.test\nSubject: Restart\n\nHello."},
            )
            assert analyzed.status_code == 200
            analysis = analyzed.json()
            analysis_id = analysis["analysis_id"]
            fetched = get_store().get(analysis_id)
            assert fetched is not None
            assert fetched.model_dump() == analysis

        set_store(AnalysisStore(path))
        with TestClient(app) as client:
            report = client.get(f"/api/report/{analysis_id}")
            assert report.status_code == 200
            assert report.headers["content-type"] == "application/pdf"
            assert report.headers["content-disposition"] == (
                f'attachment; filename="SuSoShield_Report_{analysis_id}.pdf"'
            )
            missing = client.get("/api/report/unknown987")
            assert missing.status_code == 404
            assert missing.json() == {
                "error": {
                    "code": "REPORT_NOT_FOUND",
                    "message": "The requested report was not found.",
                }
            }
    finally:
        set_store(None)


def test_api_expiry_corrupt_and_malformed_ids_use_not_found_envelope(tmp_path) -> None:
    now = [100]
    path = tmp_path / "api-errors.db"
    set_store(AnalysisStore(path, time_fn=lambda: now[0], retention_hours=1))
    try:
        with TestClient(app) as client:
            analysis = client.post(
                "/api/analyze/text", json={"raw_email": "Subject: Expire\n\nHello."}
            ).json()
            now[0] += 3601
            expired = client.get(f"/api/report/{analysis['analysis_id']}")
            assert expired.status_code == 404
            expected_error = {
                "error": {
                    "code": "REPORT_NOT_FOUND",
                    "message": "The requested report was not found.",
                }
            }
            assert expired.json() == expected_error

            with sqlite3.connect(path) as connection:
                connection.execute(
                    "INSERT INTO analyses VALUES(?,?,?,?)",
                    ("corrupt9", "not json", now[0], now[0] + 3600),
                )
            corrupt = client.get("/api/report/corrupt9")
            assert corrupt.status_code == 404
            assert corrupt.json() == expected_error

            for malformed in ("bad/id", "quote'", "雪"):
                response = client.get(f"/api/report/{malformed}")
                assert response.status_code == 404
                assert response.json()["error"]["code"] == "REPORT_NOT_FOUND"
                assert set(response.json()) == {"error"}
                assert set(response.json()["error"]) == {"code", "message"}
    finally:
        set_store(None)


def test_unwritable_database_allows_analysis_and_report(tmp_path) -> None:
    blocker = tmp_path / "file-parent"
    blocker.write_text("not a folder")
    set_store(AnalysisStore(blocker / "analysis.db"))
    try:
        with TestClient(app) as client:
            analysis = client.post(
                "/api/analyze/text", json={"raw_email": "Subject: Fallback\n\nHello."}
            )
            assert analysis.status_code == 200
            analysis_id = analysis.json()["analysis_id"]
            report = client.get(f"/api/report/{analysis_id}")
            assert report.status_code == 200
            assert report.headers["content-type"] == "application/pdf"
    finally:
        set_store(None)


def test_database_does_not_contain_raw_email_or_attachment_payload(tmp_path) -> None:
    path = tmp_path / "privacy.db"
    store = AnalysisStore(path)
    raw_body_marker = "RAW_BODY_PRIVATE_7f49d2"
    header_marker = "RAW_HEADER_PRIVATE_6c81e3"
    attachment_marker = "ATTACHMENT_PRIVATE_3a5b1c"
    raw_email = (
        f"From: sender@example.test\nX-Private: {header_marker}\n"
        "Subject: Harmless storage check\nMIME-Version: 1.0\n"
        "Content-Type: multipart/mixed; boundary=bound\n\n"
        "--bound\nContent-Type: text/plain\n\n"
        f"Ordinary message content {raw_body_marker}.\n"
        "--bound\nContent-Type: application/octet-stream\n"
        "Content-Disposition: attachment; filename=sample.bin\n"
        "Content-Transfer-Encoding: 8bit\n\n"
        f"{attachment_marker}\n--bound--\n"
    )
    from app.routes.analyze import analyze_pasted_email

    # Pipeline storage is redirected to the local test database.
    set_store(store)
    try:
        analyze_pasted_email(raw_email)
    finally:
        set_store(None)
    contents = path.read_bytes()
    assert raw_email.encode() not in contents
    assert raw_body_marker.encode() not in contents
    assert header_marker.encode() not in contents
    assert attachment_marker.encode() not in contents


def test_analyze_response_contract_fields_and_upload_text_shape(tmp_path) -> None:
    set_store(AnalysisStore(tmp_path / "contract.db"))
    try:
        with TestClient(app) as client:
            text = client.post(
                "/api/analyze/text",
                json={"raw_email": "From: sender@example.test\nSubject: Contract\n\nHello."},
            )
            upload = client.post(
                "/api/analyze/upload",
                files={"file": ("sample.eml", b"From: sender@example.test\n\nHello.", "message/rfc822")},
            )
        assert text.status_code == upload.status_code == 200
        for body in (text.json(), upload.json()):
            assert set(body) == {
                "analysis_id", "created_at", "email", "risk_score", "risk_level", "summary",
                "headers", "urls", "content_findings", "reasons", "limitations",
            }
            assert set(body["email"]) == {"sender", "recipient", "subject", "date"}
            assert set(body["headers"]) == {"spf", "dkim", "dmarc", "routing"}
            assert body["risk_level"] in {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
    finally:
        set_store(None)
