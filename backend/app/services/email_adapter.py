"""Convert extension payloads into the normalized analyzer input shape."""

from email.parser import Parser
from email import policy
from typing import Any, Mapping


def adapt_email_payload(payload: Mapping[str, Any]) -> dict[str, Any]:
    """Map a simple email payload to the shape returned by email_parser.

    The optional ``headers`` value may be raw RFC822 header text or a mapping
    of header names to values. Links are included in the plain text body so the
    existing offline URL analyzer can inspect them.
    """
    subject = _optional_text(payload.get("subject"))
    sender = _optional_text(payload.get("sender"))
    body = _optional_text(payload.get("body")) or ""
    links = payload.get("links") or []
    if not isinstance(links, (list, tuple)) or any(not isinstance(link, str) for link in links):
        raise ValueError("links must be a list of strings")

    raw_headers = _normalize_headers(payload.get("headers"))
    recipient = _first_header(raw_headers, "to")
    date = _first_header(raw_headers, "date")
    plain_body = "\n".join(part for part in (body, *links) if part)
    metadata = {
        "sender": sender if sender is not None else _first_header(raw_headers, "from"),
        "recipient": recipient,
        "subject": subject if subject is not None else _first_header(raw_headers, "subject"),
        "date": date,
    }

    return {
        **metadata,
        "metadata": metadata,
        "raw_headers": raw_headers,
        "plain_body": plain_body,
        "html_body": "",
        "attachments": [],
    }


def _normalize_headers(headers: Any) -> dict[str, list[str]]:
    if headers is None:
        return {}
    if isinstance(headers, str):
        message = Parser(policy=policy.default).parsestr(headers, headersonly=True)
        return _from_header_items(message.raw_items())
    if isinstance(headers, Mapping):
        normalized: dict[str, list[str]] = {}
        for name, values in headers.items():
            key = str(name).lower()
            items = values if isinstance(values, (list, tuple)) else [values]
            normalized[key] = [str(value) for value in items if value is not None]
        return normalized
    raise ValueError("headers must be raw header text or a header mapping")


def _from_header_items(items: Any) -> dict[str, list[str]]:
    normalized: dict[str, list[str]] = {}
    for name, value in items:
        normalized.setdefault(str(name).lower(), []).append(str(value))
    return normalized


def _first_header(headers: dict[str, list[str]], name: str) -> str | None:
    values = headers.get(name.lower(), [])
    return values[0] if values else None


def _optional_text(value: Any) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("email text fields must be strings")
    return value
