"""Offline, string-only URL analysis. This module never opens or resolves URLs."""

from difflib import SequenceMatcher
from hashlib import sha1
from html.parser import HTMLParser
import re
from typing import Any
from urllib.parse import parse_qsl, urlsplit, urlunsplit

from app.schemas import RedirectStatus, UrlFinding


# At or above this similarity ratio, a non-identical registered label is treated
# as a possible lookalike. Character substitutions below catch common exact spoofs.
LOOKALIKE_RATIO_THRESHOLD = 0.82
PROTECTED_BRANDS = ("paypal", "google", "microsoft", "apple", "amazon", "netflix", "bank.test")
URL_SHORTENERS = frozenset(("bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd"))
SUSPICIOUS_REDIRECT_PARAMS = frozenset(("redirect", "url", "next", "return", "goto"))

# These are offline examples only. They do not indicate that a URL was visited.
OFFLINE_REDIRECT_FIXTURES = frozenset(
    (
        "https://example.com/safe-redirect",
        "https://example.test/redirect-fixture",
    )
)

_URL_RE = re.compile(r"(?i)(?:https?://|ftp://|www\.)[^\s<>\"']+")
_TRAILING_URL_PUNCTUATION = ".,;:!?)]}"
_DOMAIN_IN_TEXT_RE = re.compile(
    r"(?i)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}"
)
_IPV4_RE = re.compile(r"^(?:\d{1,3}\.){3}\d{1,3}$")
_IPV6_RE = re.compile(r"^\[?(?:IPv6:)?[0-9a-f:]{2,}\]?$", re.IGNORECASE)
_ENCODED_CHAR_RE = re.compile(r"%[0-9a-f]{2}", re.IGNORECASE)
_RAW_ATTR_RE_TEMPLATE = r"(?is)\b{attr}\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s>]+))"


class _HTMLInspector(HTMLParser):
    """Collect link attributes and source-exact anchor evidence."""

    def __init__(self, html_content: str) -> None:
        super().__init__(convert_charrefs=True)
        self.html_content = html_content
        self._line_offsets = [0]
        self._line_offsets.extend(
            match.end() for match in re.finditer("\n", html_content)
        )
        self.attribute_urls: list[tuple[str, str]] = []
        self.anchors: list[dict[str, str]] = []
        self._anchor_stack: list[dict[str, Any]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        start_tag = self.get_starttag_text() or ""
        raw_offset = self._offset(self.getpos())
        normalized_attrs = {name.lower(): value or "" for name, value in attrs}
        for attr_name in ("href", "src"):
            if normalized_attrs.get(attr_name):
                raw_value = _raw_attribute_value(start_tag, attr_name)
                self.attribute_urls.append(
                    (raw_value or normalized_attrs[attr_name], start_tag)
                )
        if tag.lower() == "a":
            href = _raw_attribute_value(start_tag, "href") or normalized_attrs.get("href", "")
            if href:
                self._anchor_stack.append(
                    {"href": href, "start": raw_offset, "visible": []}
                )

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        if tag.lower() == "a" and self._anchor_stack:
            anchor = self._anchor_stack.pop()
            anchor["end"] = self._offset(self.getpos()) + len(self.get_starttag_text() or "")
            anchor["evidence"] = self.html_content[anchor["start"] : anchor["end"]]
            self.anchors.append(anchor)

    def handle_data(self, data: str) -> None:
        for anchor in self._anchor_stack:
            anchor["visible"].append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() != "a" or not self._anchor_stack:
            return
        anchor = self._anchor_stack.pop()
        offset = self._offset(self.getpos())
        end_match = re.match(r"(?is)</a\s*>", self.html_content[offset:])
        end = offset + (end_match.end() if end_match else 0)
        anchor["evidence"] = self.html_content[anchor["start"] : end]
        self.anchors.append(anchor)

    def close(self) -> None:
        super().close()
        # Malformed/unclosed anchors still get exact evidence through end of input.
        for anchor in self._anchor_stack:
            anchor["evidence"] = self.html_content[anchor["start"] :]
            self.anchors.append(anchor)
        self._anchor_stack.clear()

    def _offset(self, position: tuple[int, int]) -> int:
        line, column = position
        if line - 1 >= len(self._line_offsets):
            return len(self.html_content)
        return min(self._line_offsets[line - 1] + column, len(self.html_content))


def extract_urls(text: str) -> list[str]:
    """Extract unique URL strings from text, markup attributes, and visible text."""
    if not isinstance(text, str) or not text:
        return []
    found: list[str] = []
    seen: set[str] = set()

    def add(candidate: str) -> None:
        candidate = candidate.rstrip(_TRAILING_URL_PUNCTUATION)
        if candidate and candidate not in seen:
            seen.add(candidate)
            found.append(candidate)

    for match in _URL_RE.finditer(text):
        add(match.group(0))

    inspector = _inspect_html(text)
    for candidate, _source in inspector.attribute_urls:
        for match in _URL_RE.finditer(candidate):
            add(match.group(0))
    for anchor in inspector.anchors:
        visible = "".join(anchor["visible"])
        for match in _URL_RE.finditer(visible):
            add(match.group(0))
    return found


def analyze_urls(parsed_email: dict[str, Any]) -> list[UrlFinding]:
    """Build deterministic URL findings from parsed message text, without I/O."""
    plain_body = parsed_email.get("plain_body", "") or ""
    html_body = parsed_email.get("html_body", "") or ""
    if not isinstance(plain_body, str):
        plain_body = str(plain_body)
    if not isinstance(html_body, str):
        html_body = str(html_body)

    evidence_by_url: dict[str, str] = {}
    for source_text in (plain_body, html_body):
        for url in extract_urls(source_text):
            evidence_by_url.setdefault(url, url)

    inspector = _inspect_html(html_body)
    for anchor in inspector.anchors:
        href = anchor["href"].rstrip(_TRAILING_URL_PUNCTUATION)
        visible = "".join(anchor["visible"]).strip()
        if not href or not visible:
            continue
        if _anchor_text_mismatches(visible, href):
            evidence_by_url.setdefault(href, href)

    findings: list[UrlFinding] = []
    seen_findings: set[tuple[str, str]] = set()
    for url, evidence in evidence_by_url.items():
        host = _parse_host(url)
        if host is None:
            _append_finding(
                findings,
                seen_findings,
                url,
                "MALFORMED_URL",
                "LOW",
                "The URL could not be parsed safely.",
                evidence,
                None,
                "UNVERIFIED",
            )
            continue

        lookalike = detect_lookalike_domains(url)
        redirect_status = analyze_redirect_indicators(url)
        if _is_ip_literal(host):
            _append_finding(findings, seen_findings, url, "IP_LITERAL_HOST", "HIGH", "The URL host is an IP literal.", evidence, host, redirect_status)
        if _has_userinfo(url):
            _append_finding(findings, seen_findings, url, "DECEPTIVE_USERINFO", "HIGH", "The URL contains user information before the host.", evidence, host, redirect_status)
        if lookalike:
            _append_finding(findings, seen_findings, url, "LOOKALIKE_DOMAIN", "HIGH", f"The registered domain resembles protected brand {lookalike}.", evidence, host, redirect_status)

        is_punycode = any(label.startswith("xn--") for label in host.split("."))
        if is_punycode:
            severity = "HIGH" if lookalike else "MEDIUM"
            _append_finding(findings, seen_findings, url, "PUNYCODE_DOMAIN", severity, "The hostname contains a punycode label.", evidence, host, redirect_status)

        if _subdomain_depth(host) >= 3:
            _append_finding(findings, seen_findings, url, "EXCESSIVE_SUBDOMAINS", "MEDIUM", "The URL has at least three subdomain labels.", evidence, host, redirect_status)
        if _has_suspicious_redirect_param(url):
            _append_finding(findings, seen_findings, url, "SUSPICIOUS_REDIRECT_PARAM", "MEDIUM", "The URL contains a redirect-style query parameter; its destination was not fetched.", evidence, host, redirect_status)
        if _is_shortener(host):
            _append_finding(findings, seen_findings, url, "URL_SHORTENER", "MEDIUM", "The URL uses a known shortening domain.", evidence, host, redirect_status)

        parts = _split_url(url)
        if parts is not None and len(parts.path) > 120:
            _append_finding(findings, seen_findings, url, "VERY_LONG_PATH", "LOW", "The URL path is unusually long.", evidence, host, redirect_status)
        if len(_ENCODED_CHAR_RE.findall(url)) >= 8:
            _append_finding(findings, seen_findings, url, "MANY_ENCODED_CHARACTERS", "LOW", "The URL contains many percent-encoded characters.", evidence, host, redirect_status)

    # Add the special mismatch findings after ordinary URL checks, deduplicated by
    # the same (URL, finding type) rule used for every URL finding.
    for anchor in inspector.anchors:
        href = anchor["href"].rstrip(_TRAILING_URL_PUNCTUATION)
        visible = "".join(anchor["visible"]).strip()
        if href and visible and _anchor_text_mismatches(visible, href):
            _append_finding(
                findings,
                seen_findings,
                href,
                "DISPLAYED_LINK_MISMATCH",
                "HIGH",
                "The displayed link domain differs from its destination domain.",
                anchor.get("evidence") or href,
                _parse_host(href),
                analyze_redirect_indicators(href),
            )
    return findings


def detect_lookalike_domains(url: str) -> str | None:
    """Return a protected brand name when the registrable label looks similar."""
    host = _parse_host(url)
    if not host:
        return None
    host = host.rstrip(".").lower()
    if any(host == brand or host.endswith("." + brand) for brand in PROTECTED_BRANDS):
        return None

    label = _registrable_label(host)
    if label.startswith("xn--"):
        try:
            label = label.encode("ascii").decode("idna")
        except (UnicodeError, LookupError):
            pass
    canonical_label = _canonicalize_confusables(label)
    for brand_entry in PROTECTED_BRANDS:
        brand = brand_entry.split(".", 1)[0]
        if label == brand:
            continue
        if canonical_label == brand:
            return brand_entry
        similarity = SequenceMatcher(None, canonical_label, brand).ratio()
        if similarity >= LOOKALIKE_RATIO_THRESHOLD:
            return brand_entry
    return None


def detect_displayed_link_mismatch(html_content: str) -> list[dict[str, str]]:
    """Return exact anchor evidence for displayed domains that differ from hrefs."""
    inspector = _inspect_html(html_content)
    mismatches: list[dict[str, str]] = []
    seen: set[str] = set()
    for anchor in inspector.anchors:
        href = anchor["href"].rstrip(_TRAILING_URL_PUNCTUATION)
        visible = "".join(anchor["visible"]).strip()
        if href and visible and _anchor_text_mismatches(visible, href):
            if href not in seen:
                seen.add(href)
                mismatches.append(
                    {"url": href, "visible_text": visible, "evidence": anchor.get("evidence", "")}
                )
    return mismatches


def analyze_redirect_indicators(url: str) -> RedirectStatus:
    """Classify redirect parameters from a static fixture only; never fetch them."""
    parts = _split_url(url)
    if parts is None:
        return "UNVERIFIED"
    destinations = [
        value.strip()
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if key.lower() in SUSPICIOUS_REDIRECT_PARAMS
    ]
    if not destinations:
        return "NOT_CHECKED_OFFLINE"
    statuses = [
        "OFFLINE_FIXTURE" if _normalize_url(destination) in OFFLINE_REDIRECT_FIXTURES else "UNVERIFIED"
        for destination in destinations
    ]
    return "UNVERIFIED" if "UNVERIFIED" in statuses else "OFFLINE_FIXTURE"


def _append_finding(
    findings: list[UrlFinding],
    seen: set[tuple[str, str]],
    url: str,
    finding_type: str,
    severity: str,
    description: str,
    evidence: str,
    domain: str | None,
    redirect_status: RedirectStatus,
) -> None:
    normalized_url = _normalize_url(url)
    key = (normalized_url, finding_type)
    if key in seen:
        return
    seen.add(key)
    finding_id = "URL-" + finding_type + "-" + sha1(
        (normalized_url + finding_type).encode("utf-8", errors="replace")
    ).hexdigest()[:8]
    findings.append(
        UrlFinding(
            finding_id=finding_id,
            url=url,
            domain=domain,
            finding_type=finding_type,
            severity=severity,  # type: ignore[arg-type]
            description=description,
            evidence=evidence,
            redirect_status=redirect_status,
        )
    )


def _inspect_html(html_content: str) -> _HTMLInspector:
    inspector = _HTMLInspector(html_content)
    try:
        inspector.feed(html_content)
        inspector.close()
    except Exception:
        # Keep whatever was safely parsed before malformed markup was encountered.
        try:
            inspector.close()
        except Exception:
            pass
    return inspector


def _raw_attribute_value(start_tag: str, attr_name: str) -> str | None:
    match = re.search(_RAW_ATTR_RE_TEMPLATE.format(attr=re.escape(attr_name)), start_tag)
    if not match:
        return None
    return next((group for group in match.groups() if group is not None), "")


def _anchor_text_mismatches(visible_text: str, href: str) -> bool:
    href_host = _parse_host(href)
    if not href_host:
        return False
    domains = {match.group(0).rstrip(".").lower() for match in _DOMAIN_IN_TEXT_RE.finditer(visible_text)}
    return any(domain != href_host and not href_host.endswith("." + domain) for domain in domains)


def _parse_host(url: str) -> str | None:
    parts = _split_url(url)
    if parts is None:
        return None
    try:
        return parts.hostname.lower().rstrip(".") if parts.hostname else None
    except (ValueError, AttributeError):
        return None


def _split_url(url: str):
    if not isinstance(url, str) or not url:
        return None
    candidate = url if re.match(r"(?i)^[a-z][a-z0-9+.-]*://", url) else "http://" + url
    try:
        parts = urlsplit(candidate)
        # Accessing .port/.hostname validates several malformed authority forms.
        _ = parts.hostname
        _ = parts.port
        return parts
    except (ValueError, UnicodeError):
        return None


def _normalize_url(url: str) -> str:
    parts = _split_url(url)
    if parts is None:
        return url.strip().lower()
    scheme = parts.scheme.lower()
    netloc = parts.netloc.lower()
    return urlunsplit((scheme, netloc, parts.path, parts.query, parts.fragment))


def _registrable_label(host: str) -> str:
    labels = [label for label in host.split(".") if label]
    if len(labels) < 2:
        return labels[0] if labels else host
    # `bank.test` is explicitly a protected reserved test brand.
    if len(labels) >= 2 and ".".join(labels[-2:]) == "bank.test":
        return labels[-2]
    return labels[-2]


def _canonicalize_confusables(label: str) -> str:
    homoglyphs = str.maketrans(
        {
            "а": "a",
            "е": "e",
            "о": "o",
            "р": "p",
            "с": "c",
            "х": "x",
            "у": "y",
            "і": "i",
            "ӏ": "l",
        }
    )
    return (
        label.lower()
        .translate(homoglyphs)
        .replace("rn", "m")
        .replace("0", "o")
        .replace("1", "l")
    )


def _is_ip_literal(host: str) -> bool:
    if _IPV4_RE.fullmatch(host):
        return all(0 <= int(octet) <= 255 for octet in host.split("."))
    return bool(_IPV6_RE.fullmatch(host))


def _has_userinfo(url: str) -> bool:
    parts = _split_url(url)
    return bool(parts and "@" in parts.netloc)


def _subdomain_depth(host: str) -> int:
    labels = [label for label in host.split(".") if label]
    return max(0, len(labels) - 2)


def _has_suspicious_redirect_param(url: str) -> bool:
    parts = _split_url(url)
    return bool(
        parts
        and any(key.lower() in SUSPICIOUS_REDIRECT_PARAMS for key, _ in parse_qsl(parts.query, keep_blank_values=True))
    )


def _is_shortener(host: str) -> bool:
    return any(host == domain or host.endswith("." + domain) for domain in URL_SHORTENERS)
