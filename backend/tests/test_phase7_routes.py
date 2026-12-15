from fastapi.testclient import TestClient

from app.main import app
from app.routes import analyze as analyze_routes


CLIENT = TestClient(app)
SAMPLE_EMAIL = (
    "From: Alice <alice@example.com>\r\n"
    "To: Bob <bob@example.org>\r\n"
    "Subject: Lunch plans\r\n"
    "Date: Mon, 14 Dec 2026 10:00:00 +0000\r\n"
    "Content-Type: text/plain; charset=utf-8\r\n"
    "\r\nHello, see you at lunch.\r\n"
)


def test_upload_and_text_share_analysis_content() -> None:
    text_response = CLIENT.post("/api/analyze/text", json={"raw_email": SAMPLE_EMAIL})
    upload_response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("sample.EML", SAMPLE_EMAIL.encode("utf-8"), "message/rfc822")},
    )

    assert text_response.status_code == 200
    assert upload_response.status_code == 200
    text_result = text_response.json()
    upload_result = upload_response.json()
    assert text_result["analysis_id"] != upload_result["analysis_id"]
    assert text_result["created_at"] != ""
    assert upload_result["created_at"] != ""
    for result in (text_result, upload_result):
        result.pop("analysis_id")
        result.pop("created_at")
    assert text_result == upload_result


def test_text_empty_and_whitespace_return_empty_input() -> None:
    for raw_email in ("", " \t\r\n "):
        response = CLIENT.post("/api/analyze/text", json={"raw_email": raw_email})
        assert response.status_code == 400
        assert response.json()["error"]["code"] == "EMPTY_INPUT"


def test_text_missing_or_wrong_type_returns_validation_error() -> None:
    for payload in ({}, {"raw_email": 7}, {"raw_email": None}):
        response = CLIENT.post("/api/analyze/text", json=payload)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_upload_rejects_extension_before_reading() -> None:
    response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("message.txt", b"not an email", "text/plain")},
    )

    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"


def test_upload_empty_and_oversized_errors() -> None:
    empty_response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("empty.eml", b"", "message/rfc822")},
    )
    large_response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("large.eml", b"x" * 5_242_881, "message/rfc822")},
    )

    assert empty_response.status_code == 400
    assert empty_response.json()["error"]["code"] == "EMPTY_INPUT"
    assert large_response.status_code == 413
    assert large_response.json()["error"]["code"] == "FILE_TOO_LARGE"


def test_nonempty_unparseable_upload_maps_to_invalid_email() -> None:
    response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("invalid.eml", b"\r\n", "message/rfc822")},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_EMAIL"


def test_unexpected_pipeline_error_is_generic_500(monkeypatch) -> None:
    def fail(_raw_email: str):
        raise RuntimeError("private stack detail")

    monkeypatch.setattr(analyze_routes, "analyze_pasted_email", fail)
    client = TestClient(app, raise_server_exceptions=False)
    response = client.post("/api/analyze/text", json={"raw_email": "body"})

    assert response.status_code == 500
    assert response.json() == {
        "error": {
            "code": "INTERNAL_SERVER_ERROR",
            "message": "An internal server error occurred.",
        }
    }
    assert "private stack detail" not in response.text


def test_unknown_report_is_report_not_found() -> None:
    response = CLIENT.get("/api/report/not-a-real-analysis")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "REPORT_NOT_FOUND"


def test_successful_analysis_report_is_pdf() -> None:
    analysis = CLIENT.post("/api/analyze/text", json={"raw_email": SAMPLE_EMAIL}).json()
    response = CLIENT.get(f"/api/report/{analysis['analysis_id']}")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"] == (
        f"attachment; filename=\"SuSoShield_Report_{analysis['analysis_id']}.pdf\""
    )
    assert response.content.startswith(b"%PDF-")
