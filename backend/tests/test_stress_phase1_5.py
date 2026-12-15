import random, socket, time, urllib.request
import pytest

from app.modules.email_parser import parse_raw_email, parse_uploaded_email
from app.modules.header_analyzer import analyze_headers
from app.modules.url_analyzer import analyze_urls
from app.modules.content_analyzer import analyze_content

SEVERITIES = {"LOW", "MEDIUM", "HIGH"}
REDIRECT = {"NOT_CHECKED_OFFLINE", "OFFLINE_FIXTURE", "UNVERIFIED"}
AUTH_STATUS = {"PASS", "FAIL", "NOT_FOUND", "NOT_VERIFIED", "ERROR"}
AUTH_SOURCE = {"TRUSTED_RECEIVER", "UPLOADED_HEADER", "UNAVAILABLE"}
ROUTING = {"NORMAL", "REVIEW", "NOT_FOUND", "ERROR"}


@pytest.fixture(autouse=True)
def block_network(monkeypatch):
    def boom(*a, **k):
        raise AssertionError("NETWORK CALL ATTEMPTED - safety rule violated")
    monkeypatch.setattr(socket.socket, "connect", boom)
    monkeypatch.setattr(socket, "getaddrinfo", boom)
    monkeypatch.setattr(socket, "create_connection", boom)
    monkeypatch.setattr(urllib.request, "urlopen", boom)


def run_all(raw: str):
    parsed = parse_raw_email(raw)
    return parsed, analyze_headers(parsed), analyze_urls(parsed), analyze_content(parsed)


def check_valid(headers, urls, content):
    for a in (headers.spf, headers.dkim, headers.dmarc):
        assert a.status in AUTH_STATUS and a.source in AUTH_SOURCE and a.details
    assert headers.routing.status in ROUTING
    ids = [u.finding_id for u in urls] + [c.finding_id for c in content]
    assert len(ids) == len(set(ids)), "duplicate finding_id"
    for u in urls:
        assert u.severity in SEVERITIES and u.redirect_status in REDIRECT and u.evidence
    for c in content:
        assert c.severity in SEVERITIES and c.evidence


def timed(raw, limit=5.0):
    t = time.time()
    try:
        out = run_all(raw)
    except ValueError:
        return None  # clean rejection is allowed
    assert time.time() - t < limit, f"too slow: {time.time() - t:.1f}s"
    check_valid(*out[1:])
    return out


BASE = (
    "From: Support <support@example.com>\nTo: user@example.org\nSubject: Hello\n"
    "Date: Mon, 14 Dec 2026 10:00:00 +0000\n\nHi, see you at lunch.\n"
)

# ---------- malformed / garbage ----------
def test_random_garbage_never_crashes():
    rnd = random.Random(1234)
    for _ in range(300):
        n = rnd.randint(0, 3000)
        raw = bytes(rnd.getrandbits(8) for _ in range(n))
        try:
            parsed = parse_uploaded_email(raw, "x.eml")
        except ValueError:
            continue
        check_valid(analyze_headers(parsed), analyze_urls(parsed), analyze_content(parsed))


def test_mutated_valid_email_never_crashes():
    rnd = random.Random(99)
    for _ in range(300):
        chars = list(BASE)
        for _ in range(rnd.randint(1, 25)):
            chars[rnd.randrange(len(chars))] = chr(rnd.randint(0, 0x2FFF))
        timed("".join(chars))


@pytest.mark.parametrize("raw", [
    "", "   ", "\n\n\n", "\x00\x00\x00", "Subject", "From:", ":::::",
    "From: \xff\xfe bad", "Content-Type: multipart/mixed; boundary=\n\nx",
    "Content-Type: multipart/mixed; boundary=zz\n\n--zz\n--zz--",
    "Subject: =?UTF-8?B?!!!notbase64!!!?=\n\nbody",
    "Content-Type: text/plain; charset=made-up-charset\n\nhello",
    "From: a@example.com\r\nSubject: crlf\r\n\r\nbody\r\n",
    "\u202eSubject: rtl override\n\nbody \U0001F600",
])
def test_weird_inputs(raw):
    timed(raw)


# ---------- performance / regex slowdown ----------
@pytest.mark.parametrize("payload", [
    "a" * 200_000,
    "http://" + "a." * 50_000 + "com",
    "<a href=" * 20_000,
    "<a href='http://example.com'>" * 5_000,
    "(" * 20_000 + "password" + ")" * 20_000,
    "urgent " * 100_000,
    "http://" + "a" * 100_000,
    "<" * 50_000,
    "<div>" * 10_000 + "verify your password" + "</div>" * 10_000,
    "@" * 50_000 + "http://example.com",
    "%41" * 50_000,
    "xn--" * 20_000,
])
def test_slowdown_payloads(payload):
    timed(BASE.replace("Hi, see you at lunch.", payload), limit=8.0)


def test_many_received_headers():
    hops = "".join(
        f"Received: from h{i}.example.com by h{i+1}.example.com; Mon, 14 Dec 2026 10:{i%60:02d}:00 +0000\n"
        for i in range(5000)
    )
    timed(hops + BASE, limit=8.0)


def test_five_megabyte_body():
    big = ("lorem ipsum http://example.com/a?b=c " * 150_000)[:5_000_000]
    timed(BASE.replace("Hi, see you at lunch.", big), limit=15.0)


# ---------- correctness / safety rules ----------
def test_forged_auth_is_never_trusted():
    raw = ("Authentication-Results: mx.example.com; spf=pass; dkim=pass; dmarc=pass\n"
           "Received-SPF: pass\n" + BASE)
    _, h, _, _ = run_all(raw)
    for a in (h.spf, h.dkim, h.dmarc):
        assert a.status not in ("PASS", "FAIL"), "uploaded header treated as proof"
        assert a.source != "TRUSTED_RECEIVER"


def test_forged_fail_header_is_not_fail():
    raw = "Authentication-Results: mx.example.com; spf=fail; dkim=fail; dmarc=fail\n" + BASE
    _, h, _, _ = run_all(raw)
    for a in (h.spf, h.dkim, h.dmarc):
        assert a.status != "FAIL"


def test_missing_auth_is_not_found():
    _, h, _, _ = run_all(BASE)
    for a in (h.spf, h.dkim, h.dmarc):
        assert a.status == "NOT_FOUND" and a.source == "UNAVAILABLE"
    assert h.routing.status == "NOT_FOUND"


def test_body_only_gives_nulls():
    p, h, _, _ = run_all("Just a plain body with no headers at all.")
    assert p["sender"] is None and p["recipient"] is None
    assert p["subject"] is None and p["date"] is None


def test_upload_and_paste_identical():
    assert parse_raw_email(BASE) == parse_uploaded_email(BASE.encode(), "a.eml")


def test_benign_has_zero_findings():
    _, _, u, c = run_all(BASE)
    assert u == [] and c == []


def test_duplicate_urls_counted_once():
    body = "Visit http://192.0.2.1/login now. " * 50
    _, _, u, _ = run_all(BASE.replace("Hi, see you at lunch.", body))
    keys = [(x.url, x.finding_type) for x in u]
    assert len(keys) == len(set(keys))


def test_duplicate_phrases_counted_once():
    body = "Please verify your password immediately. " * 50
    _, _, _, c = run_all(BASE.replace("Hi, see you at lunch.", body))
    keys = [(x.finding_type, x.evidence.lower()) for x in c]
    assert len(keys) == len(set(keys))


def test_html_mismatch_detected_with_both_values():
    html = ('Content-Type: text/html; charset=utf-8\n\n'
            '<a href="https://evil.test/login">bank.test</a>')
    raw = BASE.split("\n\n")[0] + "\n" + html
    _, _, u, _ = run_all(raw)
    m = [x for x in u if "MISMATCH" in x.finding_type.upper()]
    assert m, "mismatch not detected"
    assert "bank.test" in m[0].evidence and "evil.test" in m[0].evidence


def test_ip_at_and_lookalike_urls():
    body = "http://192.0.2.1/login http://user@evil.test/x http://paypa1.example.test/a"
    _, _, u, _ = run_all(BASE.replace("Hi, see you at lunch.", body))
    assert len(u) >= 2
    assert all(x.redirect_status in REDIRECT for x in u)


def test_credential_request_is_high_with_verbatim_evidence():
    body = "Please enter your password and OTP to continue."
    raw = BASE.replace("Hi, see you at lunch.", body)
    p, _, _, c = run_all(raw)
    high = [x for x in c if x.severity == "HIGH"]
    assert high, "credential request not HIGH"
    hay = " ".join(((p["subject"] or ""), p["plain_body"], p["html_body"])).lower()
    for x in c:
        assert " ".join(x.evidence.lower().split()) in " ".join(hay.split()), "evidence not verbatim"


def test_determinism_ten_runs():
    body = "Urgent! Verify your account password at http://192.0.2.1/login <a href='https://evil.test'>bank.test</a>"
    raw = BASE.replace("Hi, see you at lunch.", body)
    snaps = []
    for _ in range(10):
        _, h, u, c = run_all(raw)
        snaps.append((h.model_dump(), [x.model_dump() for x in u], [x.model_dump() for x in c]))
    assert all(s == snaps[0] for s in snaps)
