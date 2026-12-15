"""Contract tests for the backend HTTP endpoints and offline safety rules.

T11 and T12 are frontend-only contract items and are intentionally not exercised
by this backend suite.
"""

from __future__ import annotations

from pathlib import Path
import socket
import urllib.request
from typing import get_args

from fastapi.testclient import TestClient

from app.main import app
from app.modules.content_analyzer import analyze_content
from app.modules.email_parser import parse_raw_email
from app.modules.header_analyzer import analyze_headers
from app.modules.risk_engine import calculate_risk
from app.modules.url_analyzer import analyze_urls
from app.schemas import (
    AnalysisResponse,
    AuthSource,
    AuthStatus,
    RedirectStatus,
    RiskLevel,
    RoutingStatus,
    Severity,
)


ROOT = Path(__file__).resolve().parents[1]
SAMPLES = ROOT / "samples"
BENIGN_BYTES = (SAMPLES / "benign_email.eml").read_bytes()
SUSPICIOUS_BYTES = (SAMPLES / "synthetic_suspicious_email.eml").read_bytes()
BENIGN_TEXT = BENIGN_BYTES.decode("utf-8")
SUSPICIOUS_TEXT = SUSPICIOUS_BYTES.decode("utf-8")
CLIENT = TestClient(app)


def _assert_analysis_schema(response_data: dict) -> AnalysisResponse:
    """Validate payload shape and every defined enum value against the schema."""
    result = AnalysisResponse.model_validate(response_data)
    assert result.risk_level in get_args(RiskLevel)
    for auth in (result.headers.spf, result.headers.dkim, result.headers.dmarc):
        assert auth.status in get_args(AuthStatus)
        assert auth.source in get_args(AuthSource)
        assert auth.status == auth.status.upper()
        assert auth.source == auth.source.upper()
    assert result.headers.routing.status in get_args(RoutingStatus)
    for finding in result.urls:
        assert finding.severity in get_args(Severity)
        assert finding.severity == finding.severity.upper()
        assert finding.redirect_status in get_args(RedirectStatus)
    for finding in result.content_findings:
        assert finding.severity in get_args(Severity)
        assert finding.severity == finding.severity.upper()
    return result


def test_benign_sample_is_example_com_only_and_clean() -> None:
    lowercased = BENIGN_TEXT.lower()
    assert "example.com" in lowercased
    assert all(domain not in lowercased for domain in ("evil.test", "bank.test", "192.0.2."))

    response = CLIENT.post("/api/analyze/text", json={"raw_email": BENIGN_TEXT})

    assert response.status_code == 200
    analysis = _assert_analysis_schema(response.json())
    assert analysis.risk_score == 0
    assert analysis.risk_level == "LOW"
    assert analysis.urls == []
    assert analysis.content_findings == []
    assert analysis.reasons == []


def test_synthetic_suspicious_sample_has_requested_offline_indicators() -> None:
    lowercased = SUSPICIOUS_TEXT.lower()
    for expected in ("within 24 hours", "enter your password", "192.0.2.10", "paypa1", "bank.test", "reply-to:"):
        assert expected in lowercased
    assert all(domain in lowercased for domain in ("bank.test", "evil.test", "example.test"))

    response = CLIENT.post("/api/analyze/text", json={"raw_email": SUSPICIOUS_TEXT})

    assert response.status_code == 200
    analysis = _assert_analysis_schema(response.json())
    finding_types = {finding.finding_type for finding in analysis.urls}
    assert "IP_LITERAL_HOST" in finding_types
    assert "LOOKALIKE_DOMAIN" in finding_types
    mismatch = next(item for item in analysis.urls if item.finding_type == "DISPLAYED_LINK_MISMATCH")
    assert mismatch.redirect_status == "NOT_CHECKED_OFFLINE"
    assert "https://evil.test/login" in mismatch.evidence
    assert "bank.test" in mismatch.evidence
    assert any(item.finding_type == "URGENCY" for item in analysis.content_findings)
    assert any(item.finding_type == "CREDENTIAL_REQUEST" for item in analysis.content_findings)
    assert analysis.headers.routing.status == "REVIEW"
    assert any("Reply-To" in item for item in analysis.headers.routing.findings)


def test_t01_valid_eml_upload_and_t02_paste_have_identical_schema() -> None:
    upload = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("benign_email.eml", BENIGN_BYTES, "message/rfc822")},
    )
    pasted = CLIENT.post("/api/analyze/text", json={"raw_email": BENIGN_TEXT})

    assert upload.status_code == pasted.status_code == 200
    upload_data = upload.json()
    pasted_data = pasted.json()
    _assert_analysis_schema(upload_data)
    _assert_analysis_schema(pasted_data)
    assert upload_data["analysis_id"] != pasted_data["analysis_id"]
    for data in (upload_data, pasted_data):
        data.pop("analysis_id")
        data.pop("created_at")
    assert upload_data == pasted_data


def test_t03_malformed_input_does_not_crash() -> None:
    raw_email = "Content-Type: multipart/mixed; boundary=broken\r\n\r\n--wrong-boundary\r\n\x00"
    response = CLIENT.post("/api/analyze/text", json={"raw_email": raw_email})

    assert response.status_code in (200, 400)
    if response.status_code == 200:
        _assert_analysis_schema(response.json())
    else:
        assert response.json()["error"]["code"] == "INVALID_EMAIL"


def test_t04_missing_headers_are_null_and_auth_is_not_found() -> None:
    response = CLIENT.post("/api/analyze/text", json={"raw_email": "A body with no headers."})

    assert response.status_code == 200
    analysis = _assert_analysis_schema(response.json())
    assert analysis.email.sender is None
    assert analysis.email.recipient is None
    assert analysis.email.subject is None
    assert analysis.email.date is None
    for auth in (analysis.headers.spf, analysis.headers.dkim, analysis.headers.dmarc):
        assert auth.status == "NOT_FOUND"
    assert analysis.risk_score == 0
    assert analysis.reasons == []


def test_t05_missing_auth_is_zero_points() -> None:
    response = CLIENT.post("/api/analyze/text", json={"raw_email": BENIGN_TEXT})
    analysis = _assert_analysis_schema(response.json())

    assert all(auth.status == "NOT_FOUND" for auth in (analysis.headers.spf, analysis.headers.dkim, analysis.headers.dmarc))
    assert analysis.risk_score == 0


def test_t06_suspicious_urls_are_never_visited() -> None:
    response = CLIENT.post("/api/analyze/text", json={"raw_email": SUSPICIOUS_TEXT})
    analysis = _assert_analysis_schema(response.json())
    relevant = [
        finding for finding in analysis.urls
        if finding.finding_type in {"IP_LITERAL_HOST", "LOOKALIKE_DOMAIN"}
    ]

    assert relevant
    assert all(finding.redirect_status == "NOT_CHECKED_OFFLINE" for finding in relevant)


def test_t07_html_mismatch_scores_twenty_points() -> None:
    raw_email = (
        "From: sender@example.test\r\n"
        "Content-Type: text/html; charset=utf-8\r\n\r\n"
        '<a href="https://evil.test/login">bank.test</a>'
    )
    response = CLIENT.post("/api/analyze/text", json={"raw_email": raw_email})
    analysis = _assert_analysis_schema(response.json())

    mismatch = next(item for item in analysis.urls if item.finding_type == "DISPLAYED_LINK_MISMATCH")
    assert analysis.risk_score == 20
    assert any("20 points" in reason and "bank.test" in reason and "evil.test" in reason for reason in analysis.reasons)
    assert mismatch.evidence == '<a href="https://evil.test/login">bank.test</a>'


def test_t08_credential_request_scores_twenty_with_verbatim_evidence() -> None:
    raw_email = "Subject: Notice\r\n\r\nPlease enter your password now."
    response = CLIENT.post("/api/analyze/text", json={"raw_email": raw_email})
    analysis = _assert_analysis_schema(response.json())

    credential = next(item for item in analysis.content_findings if item.finding_type == "CREDENTIAL_REQUEST")
    assert analysis.risk_score == 20
    assert credential.evidence == "enter your password"
    assert credential.evidence in raw_email
    assert any("20 points" in reason and credential.evidence in reason for reason in analysis.reasons)


def test_t09_benign_is_zero_low() -> None:
    response = CLIENT.post("/api/analyze/text", json={"raw_email": BENIGN_TEXT})
    analysis = _assert_analysis_schema(response.json())

    assert (analysis.risk_score, analysis.risk_level) == (0, "LOW")
    assert analysis.urls == []
    assert analysis.content_findings == []


def test_t10_pdf_download_endpoint() -> None:
    analysis = CLIENT.post("/api/analyze/text", json={"raw_email": BENIGN_TEXT}).json()
    response = CLIENT.get(f"/api/report/{analysis['analysis_id']}")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"] == (
        f'attachment; filename="SuSoShield_Report_{analysis["analysis_id"]}.pdf"'
    )
    assert response.content.startswith(b"%PDF-")


def test_t13_unsupported_upload_type_is_415() -> None:
    response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("message.txt", BENIGN_BYTES, "text/plain")},
    )

    assert response.status_code == 415
    assert response.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"


def test_t14_empty_upload_and_whitespace_text_are_400() -> None:
    upload = CLIENT.post("/api/analyze/upload", files={"file": ("empty.eml", b"", "message/rfc822")})
    whitespace = CLIENT.post("/api/analyze/text", json={"raw_email": " \t\r\n "})

    assert upload.status_code == whitespace.status_code == 400
    assert upload.json()["error"]["code"] == "EMPTY_INPUT"
    assert whitespace.json()["error"]["code"] == "EMPTY_INPUT"


def test_t15_unknown_report_id_is_report_not_found() -> None:
    response = CLIENT.get("/api/report/not-a-real-analysis")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "REPORT_NOT_FOUND"


def test_t16_duplicate_findings_are_counted_once() -> None:
    parsed = parse_raw_email("Body only.")
    headers = analyze_headers(parsed)
    duplicate_urls = [
        {
            "finding_id": "URL-DUPLICATE",
            "url": "http://192.0.2.20/login",
            "finding_type": "IP_LITERAL_HOST",
            "severity": "HIGH",
            "description": "IP literal host.",
            "evidence": "http://192.0.2.20/login",
            "redirect_status": "NOT_CHECKED_OFFLINE",
        },
        {
            "finding_id": "URL-DUPLICATE",
            "url": "http://192.0.2.20/login",
            "finding_type": "IP_LITERAL_HOST",
            "severity": "HIGH",
            "description": "IP literal host.",
            "evidence": "http://192.0.2.20/login",
            "redirect_status": "NOT_CHECKED_OFFLINE",
        },
    ]

    risk = calculate_risk(headers, duplicate_urls, [], parsed)

    assert risk["risk_score"] == 25
    assert len(risk["reasons"]) == 1


def test_t17_six_megabyte_upload_is_413() -> None:
    response = CLIENT.post(
        "/api/analyze/upload",
        files={"file": ("large.eml", b"x" * (6 * 1024 * 1024), "message/rfc822")},
    )

    assert response.status_code == 413
    assert response.json()["error"]["code"] == "FILE_TOO_LARGE"


def test_health_endpoint_is_the_fourth_backend_endpoint() -> None:
    response = CLIENT.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_all_analyzers_fail_if_socket_or_urllib_attempt_network_access(monkeypatch) -> None:
    def forbidden(*_args, **_kwargs):
        raise AssertionError("network access attempted during offline email analysis")

    monkeypatch.setattr(socket, "socket", forbidden)
    monkeypatch.setattr(socket, "create_connection", forbidden)
    monkeypatch.setattr(socket, "getaddrinfo", forbidden)
    monkeypatch.setattr(urllib.request, "urlopen", forbidden)
    monkeypatch.setattr(urllib.request.OpenerDirector, "open", forbidden)

    parsed = parse_raw_email(SUSPICIOUS_TEXT)
    headers = analyze_headers(parsed)
    urls = analyze_urls(parsed)
    content = analyze_content(parsed)
    risk = calculate_risk(headers, urls, content, parsed)

    assert urls
    assert risk["risk_score"] > 0
