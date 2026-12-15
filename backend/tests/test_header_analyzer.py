from app.modules.header_analyzer import (
    HIGH_SEVERITY_PREFIX,
    analyze_headers,
    get_high_severity_routing_findings,
)


def _email(raw_headers: dict[str, list[str]] | None = None) -> dict[str, object]:
    return {
        "sender": "sender@example.com",
        "raw_headers": raw_headers or {},
    }


def test_missing_authentication_and_routing_headers_are_not_found() -> None:
    result = analyze_headers(_email())

    assert result.spf.status == "NOT_FOUND"
    assert result.spf.source == "UNAVAILABLE"
    assert result.spf.details == "No SPF authentication result is available."
    assert result.dkim.status == "NOT_FOUND"
    assert result.dmarc.status == "NOT_FOUND"
    assert result.routing.status == "NOT_FOUND"
    assert result.routing.findings == []


def test_uploaded_spf_pass_claim_is_never_trusted() -> None:
    result = analyze_headers(
        _email(
            {
                "authentication-results": [
                    "mx.example.com; spf=pass smtp.mailfrom=sender@example.com"
                ]
            }
        )
    )

    assert result.spf.status == "NOT_VERIFIED"
    assert result.spf.source == "UPLOADED_HEADER"
    assert result.spf.details == (
        "Uploaded header reports spf=pass. This was not independently verified."
    )
    assert result.dkim.status == "NOT_FOUND"
    assert result.dmarc.status == "NOT_FOUND"


def test_dkim_signature_is_unverified_without_dns_or_crypto_checks() -> None:
    result = analyze_headers(
        _email({"dkim-signature": ["v=1; d=example.com; s=selector"]})
    )

    assert result.dkim.status == "NOT_VERIFIED"
    assert result.dkim.source == "UPLOADED_HEADER"
    assert "not cryptographically checked" in result.dkim.details


def test_reply_to_domain_mismatch_is_review_and_marked_high() -> None:
    result = analyze_headers(
        _email(
            {
                "reply-to": ["helper@example.org"],
                "received": ["by mx.example.com; Tue, 15 Dec 2026 10:00:00 +0000"],
            }
        )
    )

    assert result.routing.status == "REVIEW"
    assert any("Reply-To domain example.org" in f for f in result.routing.findings)
    high_findings = get_high_severity_routing_findings(result)
    assert len(high_findings) == 1
    assert high_findings[0].startswith(HIGH_SEVERITY_PREFIX)


def test_return_path_mismatch_is_marked_high() -> None:
    result = analyze_headers(
        _email(
            {
                "return-path": ["<bounce@example.org>"],
                "received": ["by mx.example.com"],
            }
        )
    )

    assert result.routing.status == "REVIEW"
    assert any("Return-Path domain example.org" in f for f in result.routing.findings)
    assert get_high_severity_routing_findings(result)


def test_clean_chronological_routing_is_normal() -> None:
    result = analyze_headers(
        _email(
            {
                # Received fields are stored newest first; analyzer checks hops oldest first.
                "received": [
                    "from mx1.example.com by mx2.example.com; Tue, 15 Dec 2026 11:00:00 +0000",
                    "from edge.example.com by mx1.example.com; Tue, 15 Dec 2026 10:00:00 +0000",
                ]
            }
        )
    )

    assert result.routing.status == "NORMAL"
    assert result.routing.findings == []


def test_out_of_order_received_timestamps_are_high_severity() -> None:
    result = analyze_headers(
        _email(
            {
                "received": [
                    "from mx1.example.com by mx2.example.com; Tue, 15 Dec 2026 09:00:00 +0000",
                    "from edge.example.com by mx1.example.com; Tue, 15 Dec 2026 10:00:00 +0000",
                ]
            }
        )
    )

    assert result.routing.status == "REVIEW"
    assert any("timestamps are out of chronological order" in f for f in result.routing.findings)
    assert get_high_severity_routing_findings(result)


def test_received_ip_literal_and_host_discontinuity_are_reviewed() -> None:
    result = analyze_headers(
        _email(
            {
                "received": [
                    "from mx1.example.com by mx2.example.com; Tue, 15 Dec 2026 11:00:00 +0000",
                    "from edge.example.com ([192.0.2.10]) by mx9.example.com; Tue, 15 Dec 2026 10:00:00 +0000",
                ]
            }
        )
    )

    assert result.routing.status == "REVIEW"
    assert any("IP literal" in f for f in result.routing.findings)
    assert any("does not match the prior hop" in f for f in result.routing.findings)


def test_malformed_received_header_returns_routing_error_without_crashing() -> None:
    result = analyze_headers(_email({"received": ["malformed trace"]}))

    assert result.routing.status == "ERROR"
    assert result.routing.findings == []
