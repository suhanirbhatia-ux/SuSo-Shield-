"""Deterministic risk scoring policy for the current offline analysis MVP.

Scoring policy:
- A HIGH URL finding (IP literal, lookalike, deceptive userinfo, or punycode
  combined with a lookalike) scores 25 points.
- DISPLAYED_LINK_MISMATCH scores 20 points and is counted only as a mismatch.
- HIGH credential-request content scores 20 points.
- Trusted authentication FAIL scores 15 points, but only when its source is
  TRUSTED_RECEIVER. Uploaded authentication headers never qualify.
- Each HIGH-severity routing finding marked by the header analyzer scores 10.
- MEDIUM findings score 10 and LOW findings score 5.
- Duplicate finding IDs count once; the total score is capped at 100.

No network access, randomness, or timestamps are used in scoring.
"""

from hashlib import sha1
from typing import Any

from app.modules.header_analyzer import get_high_severity_routing_findings


LIMITATIONS = [
    "Uploaded authentication headers were not independently verified.",
    "URLs were inspected as text only and never visited.",
    "No live DNS, DKIM cryptographic, or redirect verification was performed.",
    "Results are an automated risk indicator, not proof.",
    "Reports are stored in memory and lost on restart.",
]

_HIGH_URL_TYPES = frozenset(
    ("IP_LITERAL_HOST", "LOOKALIKE_DOMAIN", "DECEPTIVE_USERINFO", "PUNYCODE_DOMAIN")
)


def calculate_risk(
    header_results: Any,
    url_findings: list[Any],
    content_findings: list[Any],
    parsed_email: dict[str, Any],
) -> dict[str, Any]:
    """Calculate a stable 0-100 score from detected header, URL, and content findings."""
    # Records map a stable identifier to (points, severity bucket, reason).
    scored: dict[str, tuple[int, str, str]] = {}

    url_findings = list(url_findings or [])
    lookalike_urls = {
        _string_value(_value(finding, "url"))
        for finding in url_findings
        if _string_value(_value(finding, "finding_type")).upper() == "LOOKALIKE_DOMAIN"
    }

    for finding in url_findings:
        finding_id = _string_value(_value(finding, "finding_id"))
        finding_type = _string_value(_value(finding, "finding_type")).upper()
        severity = _string_value(_value(finding, "severity")).upper()
        evidence = _string_value(_value(finding, "evidence"))
        description = _string_value(_value(finding, "description")) or finding_type.replace("_", " ").lower()
        description = description.rstrip(".")

        if not finding_id or not evidence:
            continue
        if finding_type == "DISPLAYED_LINK_MISMATCH":
            points = 20
        elif (
            severity == "HIGH"
            and finding_type in _HIGH_URL_TYPES
            and (finding_type != "PUNYCODE_DOMAIN" or _string_value(_value(finding, "url")) in lookalike_urls)
        ):
            points = 25
        elif severity == "MEDIUM":
            points = 10
        elif severity == "LOW":
            points = 5
        else:
            continue

        _record(
            scored,
            finding_id,
            points,
            severity.lower(),
            f"{points} points awarded for {description}. Evidence: {evidence!r}",
        )

    for finding in content_findings or []:
        finding_id = _string_value(_value(finding, "finding_id"))
        finding_type = _string_value(_value(finding, "finding_type")).upper()
        severity = _string_value(_value(finding, "severity")).upper()
        evidence = _string_value(_value(finding, "evidence"))
        description = _string_value(_value(finding, "description")) or finding_type.replace("_", " ").lower()
        description = description.rstrip(".")

        if not finding_id or not evidence:
            continue
        if severity == "HIGH" and finding_type == "CREDENTIAL_REQUEST":
            points = 20
        elif severity == "MEDIUM":
            points = 10
        elif severity == "LOW":
            points = 5
        else:
            continue

        _record(
            scored,
            finding_id,
            points,
            severity.lower(),
            f"{points} points awarded for {description}. Evidence: {evidence!r}",
        )

    for mechanism in ("spf", "dkim", "dmarc"):
        result = _value(header_results, mechanism)
        if (
            _string_value(_value(result, "status")).upper() == "FAIL"
            and _string_value(_value(result, "source")).upper() == "TRUSTED_RECEIVER"
        ):
            details = _string_value(_value(result, "details")) or f"Trusted receiver reported {mechanism.upper()} failure."
            _record(
                scored,
                f"AUTH-{mechanism.upper()}-FAIL",
                15,
                "high",
                f"15 points awarded for trusted {mechanism.upper()} failure. Evidence: {details!r}",
            )

    high_routing_findings = get_high_severity_routing_findings(header_results)
    for finding in high_routing_findings:
        evidence = _routing_evidence(parsed_email, finding)
        finding_id = "ROUTE-" + sha1(finding.lower().encode("utf-8", errors="replace")).hexdigest()[:8]
        _record(
            scored,
            finding_id,
            10,
            "high",
            f"10 points awarded for a high-severity routing inconsistency. Evidence: {evidence!r}",
        )

    score = min(sum(record[0] for record in scored.values()), 100)
    risk_level = risk_level_for_score(score)
    ordered_records = sorted(scored.items(), key=lambda item: (-item[1][0], item[0]))
    reasons = [record[2] for _, record in ordered_records]

    if not ordered_records:
        summary = "No configured phishing indicators were detected."
    else:
        counts = {"high": 0, "medium": 0, "low": 0}
        for _, (_, severity_bucket, _) in ordered_records:
            if severity_bucket in counts:
                counts[severity_bucket] += 1
        count_parts = [
            f"{count} {severity}-severity indicator" + ("" if count == 1 else "s")
            for severity, count in counts.items()
            if count
        ]
        verb = "was" if sum(counts.values()) == 1 else "were"
        summary = (
            f"{' and '.join(count_parts)} {verb} detected, "
            f"giving a score of {score} ({risk_level})."
        )

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "summary": summary,
        "reasons": reasons,
        "limitations": list(LIMITATIONS),
    }


def risk_level_for_score(score: int) -> str:
    """Map an already capped score to the frozen RiskLevel enum."""
    bounded_score = max(0, min(int(score), 100))
    if bounded_score <= 24:
        return "LOW"
    if bounded_score <= 49:
        return "MEDIUM"
    if bounded_score <= 74:
        return "HIGH"
    return "CRITICAL"


def _record(
    scored: dict[str, tuple[int, str, str]],
    finding_id: str,
    points: int,
    severity_bucket: str,
    reason: str,
) -> None:
    candidate = (points, severity_bucket, reason)
    existing = scored.get(finding_id)
    # If malformed input reuses an ID, choose deterministically and never count twice.
    if existing is None or (-candidate[0], candidate[1], candidate[2]) < (
        -existing[0], existing[1], existing[2]
    ):
        scored[finding_id] = candidate


def _routing_evidence(parsed_email: dict[str, Any], finding: str) -> str:
    raw_headers = parsed_email.get("raw_headers", {})
    if not isinstance(raw_headers, dict):
        return finding
    if "Return-Path" in finding:
        values = raw_headers.get("return-path", [])
    elif "Reply-To" in finding:
        values = raw_headers.get("reply-to", [])
    elif "timestamps" in finding:
        values = raw_headers.get("received", [])
    else:
        values = raw_headers.get("received", [])
    if isinstance(values, str):
        return values
    if isinstance(values, (list, tuple)) and values:
        return str(values[0])
    return finding


def _value(item: Any, field: str) -> Any:
    if isinstance(item, dict):
        return item.get(field)
    return getattr(item, field, None)


def _string_value(value: Any) -> str:
    return "" if value is None else str(value)
