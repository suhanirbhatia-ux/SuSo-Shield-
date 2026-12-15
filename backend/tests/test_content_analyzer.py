from hashlib import sha1

from app.modules.content_analyzer import analyze_content


def _email(
    *,
    subject: str | None = None,
    plain_body: str = "",
    html_body: str = "",
    sender: str | None = "sender@example.test",
    attachments: list[dict[str, object]] | None = None,
    raw_headers: dict[str, list[str]] | None = None,
) -> dict[str, object]:
    return {
        "subject": subject,
        "plain_body": plain_body,
        "html_body": html_body,
        "sender": sender,
        "attachments": attachments or [],
        "raw_headers": raw_headers or {},
    }


def test_credential_request_is_high_and_keeps_exact_evidence() -> None:
    source = "Please VERIFY your Password now."
    findings = analyze_content(_email(plain_body=source))

    credential, = findings
    assert credential.finding_type == "CREDENTIAL_REQUEST"
    assert credential.severity == "HIGH"
    assert credential.evidence == "VERIFY your Password"
    assert credential.evidence in source
    assert credential.finding_id == "CNT-CREDENTIAL_REQUEST-" + sha1(
        credential.evidence.lower().encode("utf-8")
    ).hexdigest()[:8]


def test_urgency_is_medium() -> None:
    findings = analyze_content(_email(subject="Act NOW"))

    finding, = findings
    assert finding.finding_type == "URGENCY"
    assert finding.severity == "MEDIUM"
    assert finding.evidence == "Act NOW"


def test_threatening_language_is_medium() -> None:
    findings = analyze_content(_email(plain_body="Your account will be suspended."))

    finding, = findings
    assert finding.finding_type == "THREATENING_LANGUAGE"
    assert finding.severity == "MEDIUM"
    assert finding.evidence == "account will be suspended"


def test_payment_request_is_medium() -> None:
    findings = analyze_content(_email(plain_body="Please use a gift card."))

    finding, = findings
    assert finding.finding_type == "PAYMENT_REQUEST"
    assert finding.severity == "MEDIUM"
    assert finding.evidence == "gift card"


def test_account_verification_request_is_medium() -> None:
    findings = analyze_content(_email(plain_body="Confirm your identity to continue."))

    finding, = findings
    assert finding.finding_type == "ACCOUNT_VERIFICATION"
    assert finding.severity == "MEDIUM"
    assert finding.evidence == "Confirm your identity"


def test_mismatched_sender_domain_and_impersonation_indicator() -> None:
    findings = analyze_content(
        _email(plain_body="The Security Team needs your attention.", sender="support@example.test")
    )

    finding, = findings
    assert finding.finding_type == "IMPERSONATION_INDICATOR"
    assert finding.severity == "MEDIUM"
    assert finding.evidence == "Security Team"


def test_suspicious_attachment_reference_and_metadata() -> None:
    source = "Open the file invoice.EXE and enable macros."
    findings = analyze_content(
        _email(
            plain_body=source,
            attachments=[{"filename": "payload.scr", "content_type": "application/octet-stream", "size_bytes": 5}],
            raw_headers={"content-disposition": ['attachment; filename="payload.scr"']},
        )
    )

    evidence = {finding.evidence for finding in findings if finding.finding_type == "SUSPICIOUS_ATTACHMENT"}
    assert evidence == {".EXE", "enable macros", "payload.scr"}
    assert all(finding.severity == "MEDIUM" for finding in findings)
    assert ".EXE" in source and "enable macros" in source


def test_html_is_stripped_with_html_parser_and_scanned() -> None:
    findings = analyze_content(
        _email(html_body="<p>Please <b>pay now</b>.</p>")
    )

    finding, = findings
    assert finding.finding_type == "PAYMENT_REQUEST"
    assert finding.evidence == "pay now"


def test_duplicate_phrase_produces_one_finding() -> None:
    findings = analyze_content(
        _email(plain_body="Act now. Act now.")
    )

    assert len(findings) == 1
    assert findings[0].finding_type == "URGENCY"
    assert findings[0].evidence == "Act now"


def test_benign_greeting_and_password_manager_have_no_findings() -> None:
    findings = analyze_content(
        _email(
            subject="Hello",
            plain_body="I use a password manager. Have a nice day!",
            sender="friend@example.test",
        )
    )

    assert findings == []
