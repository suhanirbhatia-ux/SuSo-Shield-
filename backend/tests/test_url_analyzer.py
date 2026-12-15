import socket

from app.modules.url_analyzer import (
    analyze_redirect_indicators,
    analyze_urls,
    detect_displayed_link_mismatch,
    detect_lookalike_domains,
)


def _email(plain_body: str = "", html_body: str = "") -> dict[str, str]:
    return {"plain_body": plain_body, "html_body": html_body}


def test_ip_literal_url_is_high_with_exact_evidence() -> None:
    url = "http://192.0.2.10/login"
    finding, = analyze_urls(_email(plain_body=f"Review {url} now."))

    assert finding.finding_type == "IP_LITERAL_HOST"
    assert finding.severity == "HIGH"
    assert finding.evidence == url
    assert finding.evidence in f"Review {url} now."
    assert finding.domain == "192.0.2.10"


def test_at_sign_userinfo_is_high() -> None:
    url = "https://trusted.example.test@evil.example.test/login"
    findings = analyze_urls(_email(plain_body=url))

    userinfo, = [finding for finding in findings if finding.finding_type == "DECEPTIVE_USERINFO"]
    assert userinfo.severity == "HIGH"
    assert userinfo.evidence == url


def test_lookalike_domain_and_legitimate_brand_domain() -> None:
    assert detect_lookalike_domains("https://paypa1.test/login") == "paypal"
    assert detect_lookalike_domains("https://paypal.test/login") is None
    findings = analyze_urls(_email(plain_body="https://paypa1.test/login"))
    lookalike, = [finding for finding in findings if finding.finding_type == "LOOKALIKE_DOMAIN"]
    assert lookalike.severity == "HIGH"


def test_punycode_domain_is_medium_without_other_lookalike() -> None:
    findings = analyze_urls(_email(plain_body="https://xn--ppal-4ve.test/login"))
    punycode, = [finding for finding in findings if finding.finding_type == "PUNYCODE_DOMAIN"]

    assert punycode.severity == "MEDIUM"
    assert punycode.evidence == "https://xn--ppal-4ve.test/login"


def test_punycode_homoglyph_lookalike_is_high() -> None:
    confusable_label = "раураl".encode("idna").decode("ascii")
    url = f"https://{confusable_label}.test/login"
    findings = analyze_urls(_email(plain_body=url))
    punycode, = [finding for finding in findings if finding.finding_type == "PUNYCODE_DOMAIN"]

    assert punycode.severity == "HIGH"
    assert any(f.finding_type == "LOOKALIKE_DOMAIN" for f in findings)


def test_known_shortener_is_medium() -> None:
    findings = analyze_urls(_email(plain_body="https://bit.ly/abc"))
    shortener, = [finding for finding in findings if finding.finding_type == "URL_SHORTENER"]

    assert shortener.severity == "MEDIUM"


def test_unknown_redirect_destination_is_unverified() -> None:
    url = "https://example.test/go?next=https%3A%2F%2Fevil.test%2Flogin"
    findings = analyze_urls(_email(plain_body=url))
    redirect, = [finding for finding in findings if finding.finding_type == "SUSPICIOUS_REDIRECT_PARAM"]

    assert redirect.severity == "MEDIUM"
    assert redirect.redirect_status == "UNVERIFIED"
    assert analyze_redirect_indicators("https://example.test/go") == "NOT_CHECKED_OFFLINE"


def test_static_redirect_fixture_is_never_reported_as_verified() -> None:
    url = "https://example.test/go?url=https%3A%2F%2Fexample.test%2Fredirect-fixture"

    assert analyze_redirect_indicators(url) == "OFFLINE_FIXTURE"


def test_displayed_link_mismatch_quotes_exact_anchor_source() -> None:
    anchor = '<a href="https://evil.test/login">bank.test</a>'
    mismatches = detect_displayed_link_mismatch(anchor)
    findings = analyze_urls(_email(html_body=anchor))
    mismatch, = [finding for finding in findings if finding.finding_type == "DISPLAYED_LINK_MISMATCH"]

    assert mismatches[0]["evidence"] == anchor
    assert mismatch.severity == "HIGH"
    assert mismatch.evidence == anchor
    assert mismatch.evidence in anchor


def test_same_url_repeated_three_times_yields_one_finding_per_type() -> None:
    url = "http://192.0.2.10/login"
    findings = analyze_urls(_email(plain_body=f"{url} {url} {url}"))

    assert len(findings) == 1
    assert findings[0].finding_type == "IP_LITERAL_HOST"
    assert findings[0].finding_id.startswith("URL-IP_LITERAL_HOST-")


def test_finding_id_is_stable_for_same_normalized_url_and_type() -> None:
    first = analyze_urls(_email(plain_body="https://paypa1.test/login"))
    second = analyze_urls(_email(plain_body="https://PAYPA1.test/login"))
    first_id = next(f.finding_id for f in first if f.finding_type == "LOOKALIKE_DOMAIN")
    second_id = next(f.finding_id for f in second if f.finding_type == "LOOKALIKE_DOMAIN")

    assert first_id == second_id


def test_subdomain_depth_and_encoded_query_heuristics() -> None:
    url = "https://a.b.c.example.test/login?next=%61%62%63%64%65%66%67%68"
    findings = analyze_urls(_email(plain_body=url))

    assert any(f.finding_type == "EXCESSIVE_SUBDOMAINS" and f.severity == "MEDIUM" for f in findings)
    assert any(f.finding_type == "SUSPICIOUS_REDIRECT_PARAM" for f in findings)
    assert any(f.finding_type == "MANY_ENCODED_CHARACTERS" and f.severity == "LOW" for f in findings)


def test_malformed_url_does_not_crash_and_has_no_domain() -> None:
    findings = analyze_urls(_email(plain_body="http://["))

    malformed, = [finding for finding in findings if finding.finding_type == "MALFORMED_URL"]
    assert malformed.domain is None
    assert malformed.evidence == "http://["


def test_url_analysis_never_calls_socket(monkeypatch) -> None:
    def fail_if_network(*args, **kwargs):
        raise AssertionError("network socket must not be used")

    monkeypatch.setattr(socket, "socket", fail_if_network)
    findings = analyze_urls(_email(plain_body="https://paypa1.test/login"))

    assert findings
