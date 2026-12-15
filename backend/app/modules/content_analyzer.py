"""Deterministic text heuristics for common phishing language."""

from email.utils import getaddresses
from hashlib import sha1
from html.parser import HTMLParser
import re
from typing import Any

from app.schemas import ContentFinding


# Patterns intentionally require a request or an explicit phishing phrase. This
# avoids flagging neutral mentions such as "use a password manager".
_RULES: tuple[tuple[str, str, re.Pattern[str]], ...] = (
    (
        "CREDENTIAL_REQUEST",
        "HIGH",
        re.compile(
            r"\b(?:verify\s+your\s+password|enter\s+your\s+login|"
            r"(?:enter|provide|send|share|submit|confirm|verify)\s+(?:your\s+)?"
            r"(?:password|OTP|PIN|one[- ]time\s+(?:password|passcode))|"
            r"your\s+(?:OTP|PIN)\s+(?:is\s+required|is\s+needed))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "URGENCY",
        "MEDIUM",
        re.compile(r"\b(?:immediately|within\s+24\s+hours|act\s+now|urgent)\b", re.IGNORECASE),
    ),
    (
        "THREATENING_LANGUAGE",
        "MEDIUM",
        re.compile(r"\baccount\s+will\s+be\s+(?:suspended|closed)\b|\blegal\s+action\b", re.IGNORECASE),
    ),
    (
        "PAYMENT_REQUEST",
        "MEDIUM",
        re.compile(r"\b(?:wire\s+transfer|gift\s+card|pay\s+now|invoice\s+overdue)\b", re.IGNORECASE),
    ),
    (
        "ACCOUNT_VERIFICATION",
        "MEDIUM",
        re.compile(r"\b(?:verify\s+your\s+account|confirm\s+your\s+identity)\b", re.IGNORECASE),
    ),
)
_IMPERSONATION_PATTERNS = (
    (re.compile(r"\bIT\s+department\b", re.IGNORECASE), frozenset(("it", "informationtechnology"))),
    (re.compile(r"\bsecurity\s+team\b", re.IGNORECASE), frozenset(("security",))),
    (re.compile(r"\bbank\s+support\b", re.IGNORECASE), frozenset(("bank",))),
)
_SUSPICIOUS_EXTENSION_RE = re.compile(r"\.(?:exe|zip|scr)\b", re.IGNORECASE)
_ENABLE_MACROS_RE = re.compile(r"\benable\s+macros\b", re.IGNORECASE)


class _VisibleTextParser(HTMLParser):
    """Extract literal HTML text chunks, excluding tags and entity spellings."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.chunks: list[str] = []

    def handle_data(self, data: str) -> None:
        if data:
            self.chunks.append(data)


def analyze_content(parsed_email: dict[str, Any]) -> list[ContentFinding]:
    """Return stable, evidence-backed findings from subject and message bodies."""
    sources: list[tuple[str, str]] = []
    subject = parsed_email.get("subject")
    if isinstance(subject, str) and subject:
        sources.append(("subject", subject))
    plain_body = parsed_email.get("plain_body", "")
    if isinstance(plain_body, str) and plain_body:
        sources.append(("plain_body", plain_body))

    html_body = parsed_email.get("html_body", "")
    if isinstance(html_body, str) and html_body:
        parser = _VisibleTextParser()
        try:
            parser.feed(html_body)
            parser.close()
        except Exception:
            # Preserve any safely parsed text if the HTML is malformed.
            pass
        sources.extend(("html_body", chunk) for chunk in parser.chunks)

    findings: list[ContentFinding] = []
    seen: set[tuple[str, str]] = set()

    for _source_name, text in sources:
        for finding_type, severity, pattern in _RULES:
            for match in pattern.finditer(text):
                _append_finding(
                    findings, seen, finding_type, severity, match.group(0),
                    _description(finding_type),
                )

        sender_domain = _sender_domain(parsed_email.get("sender"))
        if sender_domain:
            labels = set(sender_domain.split("."))
            for pattern, expected_domain_tokens in _IMPERSONATION_PATTERNS:
                for match in pattern.finditer(text):
                    if labels.isdisjoint(expected_domain_tokens):
                        _append_finding(
                            findings,
                            seen,
                            "IMPERSONATION_INDICATOR",
                            "MEDIUM",
                            match.group(0),
                            "An organizational support identity is claimed from a sender domain that does not match its name.",
                        )

        for match in _SUSPICIOUS_EXTENSION_RE.finditer(text):
            _append_finding(
                findings, seen, "SUSPICIOUS_ATTACHMENT", "MEDIUM", match.group(0),
                "The message references a potentially executable or archive attachment type.",
            )
        for match in _ENABLE_MACROS_RE.finditer(text):
            _append_finding(
                findings, seen, "SUSPICIOUS_ATTACHMENT", "MEDIUM", match.group(0),
                "The message asks the reader to enable macros.",
            )

    _scan_attachment_metadata(parsed_email, findings, seen)
    return findings


def _scan_attachment_metadata(
    parsed_email: dict[str, Any],
    findings: list[ContentFinding],
    seen: set[tuple[str, str]],
) -> None:
    attachments = parsed_email.get("attachments", [])
    raw_headers = parsed_email.get("raw_headers", {})
    header_text = "\n".join(
        str(value)
        for values in raw_headers.values()
        for value in (values if isinstance(values, (list, tuple)) else [values])
    ) if isinstance(raw_headers, dict) else ""

    for attachment in attachments if isinstance(attachments, list) else []:
        if not isinstance(attachment, dict):
            continue
        filename = attachment.get("filename")
        if not isinstance(filename, str):
            continue
        if not _SUSPICIOUS_EXTENSION_RE.search(filename):
            continue

        # The filename metadata may be decoded. Only quote it if that exact text
        # also occurs in the submitted headers; otherwise quote the literal extension.
        evidence = filename if filename in header_text else None
        if evidence is None:
            match = _SUSPICIOUS_EXTENSION_RE.search(header_text)
            if match:
                evidence = match.group(0)
        if evidence:
            _append_finding(
                findings, seen, "SUSPICIOUS_ATTACHMENT", "MEDIUM", evidence,
                "Attachment metadata names a potentially executable or archive file type.",
            )


def _append_finding(
    findings: list[ContentFinding],
    seen: set[tuple[str, str]],
    finding_type: str,
    severity: str,
    evidence: str,
    description: str,
) -> None:
    key = (finding_type, evidence)
    if key in seen:
        return
    seen.add(key)
    digest = sha1(evidence.lower().encode("utf-8", errors="replace")).hexdigest()[:8]
    findings.append(
        ContentFinding(
            finding_id=f"CNT-{finding_type}-{digest}",
            finding_type=finding_type,
            severity=severity,  # type: ignore[arg-type]
            description=description,
            evidence=evidence,
        )
    )


def _sender_domain(sender: Any) -> str | None:
    if not isinstance(sender, str) or not sender:
        return None
    for _display_name, address in getaddresses([sender]):
        if "@" in address:
            domain = address.rsplit("@", 1)[1].strip().rstrip(".").lower()
            return domain or None
    return None


def _description(finding_type: str) -> str:
    return {
        "CREDENTIAL_REQUEST": "The message requests sensitive sign-in or authentication information.",
        "URGENCY": "The message uses urgent language to pressure the reader.",
        "THREATENING_LANGUAGE": "The message threatens account consequences or legal action.",
        "PAYMENT_REQUEST": "The message requests payment or a financial transfer.",
        "ACCOUNT_VERIFICATION": "The message asks the reader to verify account or identity information.",
    }[finding_type]
