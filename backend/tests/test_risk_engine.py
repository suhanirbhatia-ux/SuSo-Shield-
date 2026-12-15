from app.modules.risk_engine import LIMITATIONS, calculate_risk, risk_level_for_score
from app.schemas import AuthResult, ContentFinding, HeadersAnalysis, RoutingResult, UrlFinding


def _headers(
    *,
    auth_status: str = "NOT_FOUND",
    auth_source: str = "UNAVAILABLE",
    routing_findings: list[str] | None = None,
) -> HeadersAnalysis:
    auth = AuthResult(status=auth_status, source=auth_source, details="Test auth result.")
    return HeadersAnalysis(
        spf=auth,
        dkim=auth,
        dmarc=auth,
        routing=RoutingResult(
            status="REVIEW" if routing_findings else "NOT_FOUND",
            details="Test routing.",
            findings=routing_findings or [],
        ),
    )


def _url(
    finding_id: str,
    finding_type: str = "IP_LITERAL_HOST",
    severity: str = "HIGH",
    evidence: str = "http://192.0.2.1/login",
    url: str = "http://192.0.2.1/login",
) -> UrlFinding:
    return UrlFinding(
        finding_id=finding_id,
        url=url,
        domain="192.0.2.1",
        finding_type=finding_type,
        severity=severity,
        description=f"Test {finding_type} finding.",
        evidence=evidence,
        redirect_status="NOT_CHECKED_OFFLINE",
    )


def _content(
    finding_id: str,
    finding_type: str = "CREDENTIAL_REQUEST",
    severity: str = "HIGH",
    evidence: str = "enter your password",
) -> ContentFinding:
    return ContentFinding(
        finding_id=finding_id,
        finding_type=finding_type,
        severity=severity,
        description=f"Test {finding_type} finding.",
        evidence=evidence,
    )


def _risk(**kwargs):
    return calculate_risk(
        header_results=kwargs.pop("headers", _headers()),
        url_findings=kwargs.pop("urls", []),
        content_findings=kwargs.pop("content", []),
        parsed_email=kwargs.pop("parsed_email", {"raw_headers": {}}),
    )


def test_high_url_finding_scores_25_points() -> None:
    result = _risk(urls=[_url("URL-1")])

    assert result["risk_score"] == 25
    assert result["risk_level"] == "MEDIUM"
    assert "25 points" in result["reasons"][0]
    assert "http://192.0.2.1/login" in result["reasons"][0]


def test_displayed_link_mismatch_scores_only_20_points() -> None:
    result = _risk(
        urls=[
            _url(
                "URL-MISMATCH",
                "DISPLAYED_LINK_MISMATCH",
                evidence='<a href="https://evil.test/login">bank.test</a>',
                url="https://evil.test/login",
            )
        ]
    )

    assert result["risk_score"] == 20
    assert "20 points" in result["reasons"][0]


def test_high_credential_content_scores_20_points() -> None:
    result = _risk(content=[_content("CNT-CREDENTIAL")])

    assert result["risk_score"] == 20


def test_trusted_authentication_failure_scores_15_points() -> None:
    result = _risk(headers=_headers(auth_status="FAIL", auth_source="TRUSTED_RECEIVER"))

    assert result["risk_score"] == 45
    assert any("15 points" in reason for reason in result["reasons"])


def test_high_routing_finding_scores_10_points() -> None:
    finding = "[HIGH] Reply-To domain attacker.example differs from From domain example.test."
    result = _risk(
        headers=_headers(routing_findings=[finding]),
        parsed_email={"raw_headers": {"reply-to": ["attacker@example.org"]}},
    )

    assert result["risk_score"] == 10
    assert "attacker@example.org" in result["reasons"][0]


def test_medium_and_low_findings_score_10_and_5_points() -> None:
    result = _risk(
        urls=[_url("URL-MED", "URL_SHORTENER", "MEDIUM", "https://bit.ly/abc", "https://bit.ly/abc")],
        content=[_content("CNT-LOW", "WEAK_SIGNAL", "LOW", "unexpected phrasing")],
    )

    assert result["risk_score"] == 15
    assert any("10 points" in reason for reason in result["reasons"])
    assert any("5 points" in reason for reason in result["reasons"])


def test_score_is_capped_at_100() -> None:
    findings = [_url(f"URL-{index}", evidence=f"http://192.0.2.{index}/x") for index in range(1, 6)]
    result = _risk(urls=findings)

    assert result["risk_score"] == 100
    assert result["risk_level"] == "CRITICAL"


def test_risk_level_threshold_boundaries() -> None:
    assert risk_level_for_score(24) == "LOW"
    assert risk_level_for_score(25) == "MEDIUM"
    assert risk_level_for_score(49) == "MEDIUM"
    assert risk_level_for_score(50) == "HIGH"
    assert risk_level_for_score(74) == "HIGH"
    assert risk_level_for_score(75) == "CRITICAL"


def test_duplicate_finding_id_counts_once() -> None:
    result = _risk(urls=[_url("URL-DUP"), _url("URL-DUP")])

    assert result["risk_score"] == 25
    assert len(result["reasons"]) == 1


def test_punycode_scores_high_only_when_lookalike_is_also_detected() -> None:
    punycode = _url("URL-PUNY", "PUNYCODE_DOMAIN", "HIGH", "https://xn--spoof.test")
    unpaired_result = _risk(urls=[punycode])
    paired_result = _risk(
        urls=[
            punycode,
            _url("URL-LOOKALIKE", "LOOKALIKE_DOMAIN", "HIGH", "https://xn--spoof.test"),
        ]
    )

    assert unpaired_result["risk_score"] == 0
    assert paired_result["risk_score"] == 50


def test_untrusted_or_missing_authentication_awards_zero() -> None:
    uploaded = AuthResult(status="NOT_VERIFIED", source="UPLOADED_HEADER", details="Uploaded spf=pass.")
    missing = AuthResult(status="NOT_FOUND", source="UNAVAILABLE", details="No result.")
    headers = HeadersAnalysis(
        spf=uploaded,
        dkim=missing,
        dmarc=missing,
        routing=RoutingResult(status="NOT_FOUND", details="No routing.", findings=[]),
    )

    result = _risk(headers=headers)

    assert result["risk_score"] == 0
    assert result["risk_level"] == "LOW"
    assert result["reasons"] == []


def test_benign_input_is_zero_low_with_fixed_limitations() -> None:
    result = _risk()

    assert result["risk_score"] == 0
    assert result["risk_level"] == "LOW"
    assert result["summary"] == "No configured phishing indicators were detected."
    assert result["reasons"] == []
    assert result["limitations"] == LIMITATIONS


def test_reasons_are_sorted_by_points_then_finding_id() -> None:
    result = _risk(
        urls=[_url("URL-Z", evidence="http://192.0.2.1/z"), _url("URL-A", evidence="http://192.0.2.2/a")],
        content=[_content("CNT-B", "CREDENTIAL_REQUEST", "HIGH", "verify your password")],
    )

    assert [reason.split(" points", 1)[0] for reason in result["reasons"]] == ["25", "25", "20"]
    assert result["reasons"][0].endswith("Evidence: 'http://192.0.2.2/a'")
    assert result["reasons"][1].endswith("Evidence: 'http://192.0.2.1/z'")


def test_calculation_is_deterministic() -> None:
    arguments = {
        "urls": [_url("URL-2"), _url("URL-1", evidence="http://192.0.2.2/login")],
        "content": [_content("CNT-1")],
    }

    assert _risk(**arguments) == _risk(**arguments)
