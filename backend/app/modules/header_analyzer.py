"""Offline header analysis with explicit distrust of uploaded auth results."""

from datetime import datetime, timezone
from email.utils import getaddresses, parsedate_to_datetime
import re
from typing import Any

from app.schemas import AuthResult, HeadersAnalysis, RoutingResult


HIGH_SEVERITY_PREFIX = "[HIGH] "
_AUTH_CLAIM_RE = {
    "spf": re.compile(r"(?:^|[;\s])spf\s*=\s*([a-z0-9_-]+)", re.IGNORECASE),
    "dkim": re.compile(r"(?:^|[;\s])dkim\s*=\s*([a-z0-9_-]+)", re.IGNORECASE),
    "dmarc": re.compile(r"(?:^|[;\s])dmarc\s*=\s*([a-z0-9_-]+)", re.IGNORECASE),
}
_AUTH_MECHANISM_RE = {
    mechanism: re.compile(rf"(?:^|[;\s]){mechanism}(?:\s*=|\b)", re.IGNORECASE)
    for mechanism in _AUTH_CLAIM_RE
}
_SPF_RESULT_RE = re.compile(
    r"^\s*(pass|fail|softfail|neutral|none|temperror|permerror)\b",
    re.IGNORECASE,
)
_RECEIVED_FROM_RE = re.compile(r"(?:^|\s)from\s+([^\s;()]+)", re.IGNORECASE)
_RECEIVED_BY_RE = re.compile(r"(?:^|\s)by\s+([^\s;()]+)", re.IGNORECASE)
_IPV4_RE = re.compile(r"(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?![\w.])")
_IP_LITERAL_RE = re.compile(r"\[(?:IPv6:)?[0-9a-f:.]+\]", re.IGNORECASE)


def analyze_headers(parsed_email: dict[str, Any]) -> HeadersAnalysis:
    """Analyze untrusted header claims and Received routing without network access."""
    try:
        raw_headers = parsed_email.get("raw_headers", {})
        if not isinstance(raw_headers, dict):
            raise TypeError("raw_headers must be a mapping")
        normalized_headers = {
            str(name).lower(): _as_header_values(values)
            for name, values in raw_headers.items()
        }
        spf = _analyze_auth_mechanism(
            "spf",
            normalized_headers,
            trigger_headers=("authentication-results", "received-spf"),
        )
        dkim = _analyze_auth_mechanism(
            "dkim",
            normalized_headers,
            trigger_headers=("authentication-results", "dkim-signature"),
        )
        dmarc = _analyze_auth_mechanism(
            "dmarc",
            normalized_headers,
            trigger_headers=("authentication-results",),
        )
    except Exception:
        spf = _auth_error("SPF")
        dkim = _auth_error("DKIM")
        dmarc = _auth_error("DMARC")
        normalized_headers = {}

    try:
        routing = _analyze_routing(parsed_email, normalized_headers)
    except Exception:
        routing = RoutingResult(
            status="ERROR",
            details="Routing headers could not be analyzed safely.",
            findings=[],
        )

    return HeadersAnalysis(spf=spf, dkim=dkim, dmarc=dmarc, routing=routing)


def get_high_severity_routing_findings(
    headers_analysis: HeadersAnalysis,
) -> list[str]:
    """Return routing findings marked high severity for the risk engine."""
    return [
        finding
        for finding in headers_analysis.routing.findings
        if finding.startswith(HIGH_SEVERITY_PREFIX)
    ]


def _as_header_values(values: Any) -> list[str]:
    if values is None:
        return []
    if isinstance(values, (str, bytes)):
        values = [values]
    if not isinstance(values, (list, tuple)):
        raise TypeError("header values must be a sequence")
    return [value.decode("utf-8", errors="replace") if isinstance(value, bytes) else str(value) for value in values]


def _analyze_auth_mechanism(
    mechanism: str,
    raw_headers: dict[str, list[str]],
    trigger_headers: tuple[str, ...],
) -> AuthResult:
    authentication_results = raw_headers.get("authentication-results", [])
    claims: list[str] = []
    claim_pattern = _AUTH_CLAIM_RE[mechanism]
    for value in authentication_results:
        claims.extend(
            f"{mechanism}={match.group(1).lower()}"
            for match in claim_pattern.finditer(value)
        )
    mechanism_claim_present = any(
        _AUTH_MECHANISM_RE[mechanism].search(value)
        for value in authentication_results
    )
    trigger_present = mechanism_claim_present or any(
        raw_headers.get(name)
        for name in trigger_headers
        if name != "authentication-results"
    )

    if mechanism == "spf":
        for value in raw_headers.get("received-spf", []):
            match = _SPF_RESULT_RE.search(value)
            if match:
                claims.append(f"spf={match.group(1).lower()}")

    # Preserve each unique claim in header order, while never treating it as proof.
    claims = list(dict.fromkeys(claims))
    if claims:
        detail = (
            f"Uploaded header reports {', '.join(claims)}. "
            "This was not independently verified."
        )
        return AuthResult(status="NOT_VERIFIED", source="UPLOADED_HEADER", details=detail)

    if trigger_present:
        if mechanism == "dkim" and raw_headers.get("dkim-signature"):
            detail = "An uploaded DKIM-Signature header is present. The signature was not cryptographically checked."
        elif mechanism == "spf" and raw_headers.get("received-spf"):
            detail = "An uploaded Received-SPF header is present, but its result could not be parsed or verified."
        else:
            detail = f"An uploaded authentication header is present, but it makes no parseable {mechanism.upper()} claim."
        return AuthResult(status="NOT_VERIFIED", source="UPLOADED_HEADER", details=detail)

    return AuthResult(
        status="NOT_FOUND",
        source="UNAVAILABLE",
        details=f"No {mechanism.upper()} authentication result is available.",
    )


def _auth_error(mechanism: str) -> AuthResult:
    return AuthResult(
        status="ERROR",
        source="UNAVAILABLE",
        details=f"{mechanism} authentication headers could not be analyzed.",
    )


def _analyze_routing(
    parsed_email: dict[str, Any], raw_headers: dict[str, list[str]]
) -> RoutingResult:
    received_values = raw_headers.get("received", [])
    if not received_values:
        return RoutingResult(
            status="NOT_FOUND",
            details="No Received routing headers are available.",
            findings=[],
        )

    hops = [_parse_received_hop(value) for value in received_values]
    findings: list[str] = []

    from_domain = _address_domain(parsed_email.get("sender"))
    return_path_domain = _header_address_domain(raw_headers, "return-path")
    reply_to_domain = _header_address_domain(raw_headers, "reply-to")
    if from_domain and return_path_domain and from_domain != return_path_domain:
        findings.append(
            HIGH_SEVERITY_PREFIX
            + f"Return-Path domain {return_path_domain} differs from From domain {from_domain}."
        )
    if from_domain and reply_to_domain and from_domain != reply_to_domain:
        findings.append(
            HIGH_SEVERITY_PREFIX
            + f"Reply-To domain {reply_to_domain} differs from From domain {from_domain}."
        )

    # Received fields are prepended as mail moves through servers. Reverse their
    # stored header order to inspect the route from the earliest hop to the latest.
    chronological_hops = list(reversed(hops))
    for index, hop in enumerate(chronological_hops):
        if _contains_ip_literal(hop["raw"]):
            findings.append(
                f"Received hop {index + 1} contains an IP literal; this route was not independently verified."
            )
        if index > 0:
            prior_by = chronological_hops[index - 1]["by_host"]
            current_from = hop["from_host"]
            if prior_by and current_from and not _hosts_equal(prior_by, current_from):
                findings.append(
                    f"Received hop {index + 1} starts at {current_from}, which does not match the prior hop's receiving host {prior_by}."
                )

    timestamped_hops = [hop for hop in chronological_hops if hop["timestamp"] is not None]
    for earlier, later in zip(timestamped_hops, timestamped_hops[1:]):
        if later["timestamp"] < earlier["timestamp"]:
            findings.append(
                HIGH_SEVERITY_PREFIX
                + "Received hop timestamps are out of chronological order."
            )
            break

    if findings:
        return RoutingResult(
            status="REVIEW",
            details="One or more routing indicators need manual review.",
            findings=findings,
        )
    return RoutingResult(
        status="NORMAL",
        details="No routing inconsistencies were detected in the uploaded headers.",
        findings=[],
    )


def _parse_received_hop(value: str) -> dict[str, Any]:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Received header is empty or malformed")

    from_match = _RECEIVED_FROM_RE.search(value)
    by_match = _RECEIVED_BY_RE.search(value)
    if not by_match:
        raise ValueError("Received header has no receiving host")

    timestamp = None
    if ";" in value:
        date_text = value.rsplit(";", 1)[1].strip()
        try:
            parsed_date = parsedate_to_datetime(date_text)
            if parsed_date is not None:
                if parsed_date.tzinfo is None:
                    parsed_date = parsed_date.replace(tzinfo=timezone.utc)
                timestamp = parsed_date.astimezone(timezone.utc)
        except (TypeError, ValueError, OverflowError):
            timestamp = None

    return {
        "raw": value,
        "from_host": from_match.group(1).strip("[]").rstrip(".").lower() if from_match else None,
        "by_host": by_match.group(1).strip("[]").rstrip(".").lower(),
        "timestamp": timestamp,
    }


def _address_domain(value: Any) -> str | None:
    if value is None:
        return None
    addresses = getaddresses([str(value)])
    for _display_name, address in addresses:
        if "@" in address:
            domain = address.rsplit("@", 1)[1].strip().rstrip(".").lower()
            if domain:
                return domain
    return None


def _header_address_domain(
    raw_headers: dict[str, list[str]], header_name: str
) -> str | None:
    values = raw_headers.get(header_name, [])
    return _address_domain(values[0]) if values else None


def _contains_ip_literal(value: str) -> bool:
    return bool(_IP_LITERAL_RE.search(value) or _IPV4_RE.search(value))


def _hosts_equal(first: str, second: str) -> bool:
    return first.rstrip(".").lower() == second.rstrip(".").lower()
