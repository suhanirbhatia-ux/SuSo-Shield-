from fastapi.testclient import TestClient

from app.main import app
from app.services.email_adapter import adapt_email_payload


CLIENT = TestClient(app)


def test_adapter_matches_normalized_parser_shape() -> None:
    parsed = adapt_email_payload(
        {
            "subject": "Account notice",
            "sender": "sender@example.test",
            "body": "Please review this message.",
            "links": ["https://example.test/path"],
            "headers": "To: reader@example.test\nDate: Tue, 15 Dec 2026 10:00:00 +0000\nX-Trace: abc",
        }
    )

    assert parsed == {
        "sender": "sender@example.test",
        "recipient": "reader@example.test",
        "subject": "Account notice",
        "date": "Tue, 15 Dec 2026 10:00:00 +0000",
        "metadata": {
            "sender": "sender@example.test",
            "recipient": "reader@example.test",
            "subject": "Account notice",
            "date": "Tue, 15 Dec 2026 10:00:00 +0000",
        },
        "raw_headers": {
            "to": ["reader@example.test"],
            "date": ["Tue, 15 Dec 2026 10:00:00 +0000"],
            "x-trace": ["abc"],
        },
        "plain_body": "Please review this message.\nhttps://example.test/path",
        "html_body": "",
        "attachments": [],
    }


def test_extension_route_returns_frozen_analysis_response_shape() -> None:
    response = CLIENT.post(
        "/extension/analyze",
        json={
            "subject": "Lunch plans",
            "sender": "alice@example.com",
            "body": "Hello, see you at lunch.",
            "links": [],
            "headers": {"To": "bob@example.org"},
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert set(result) == {
        "analysis_id", "created_at", "email", "risk_score", "risk_level", "summary",
        "headers", "urls", "content_findings", "reasons", "limitations",
    }
    assert result["email"] == {
        "sender": "alice@example.com",
        "recipient": "bob@example.org",
        "subject": "Lunch plans",
        "date": None,
    }
    assert result["risk_level"] == "LOW"


def test_extension_route_rejects_unexpected_payload_fields() -> None:
    response = CLIENT.post(
        "/extension/analyze",
        json={"subject": "Hi", "sender": "a@example.test", "body": "Hello", "links": [], "extra": True},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
