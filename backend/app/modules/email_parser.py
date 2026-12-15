"""Parse raw email data without opening links or extracting attachment content."""

from email import message_from_bytes, policy
from email.message import Message
from typing import Any


_TEXT_FIELDS = ("sender", "recipient", "subject", "date")


def parse_raw_email(raw_email: str) -> dict[str, Any]:
    """Parse pasted text through the same byte-based path as uploaded messages."""
    if not isinstance(raw_email, str):
        raise ValueError("Email input must be text.")
    return _parse_email_bytes(raw_email.encode("utf-8"))


def parse_uploaded_email(file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Parse uploaded .eml bytes; filename is accepted for the pipeline interface."""
    if not isinstance(file_bytes, bytes):
        raise ValueError("Uploaded email must be bytes.")
    return _parse_email_bytes(file_bytes)


def normalize_email(msg: Message) -> dict[str, Any]:
    """Convert an email.message object into the stable analysis input shape."""
    headers: dict[str, list[str]] = {}
    try:
        header_items = msg.raw_items()
    except (AttributeError, TypeError):
        header_items = msg.items()

    for name, value in header_items:
        normalized_name = str(name).lower()
        headers.setdefault(normalized_name, []).append(str(value))

    values: dict[str, str | None] = {}
    for output_name, header_name in zip(_TEXT_FIELDS, ("From", "To", "Subject", "Date")):
        value = msg.get(header_name)
        values[output_name] = None if value is None else str(value)

    plain_chunks: list[str] = []
    html_chunks: list[str] = []
    attachments: list[dict[str, Any]] = []

    try:
        parts = msg.walk()
    except (AttributeError, TypeError):
        parts = (msg,)

    for part in parts:
        try:
            if part.is_multipart():
                continue

            filename = part.get_filename()
            disposition = part.get_content_disposition()
            if disposition == "attachment" or filename is not None:
                attachments.append(
                    {
                        "filename": filename,
                        "content_type": _safe_content_type(part),
                        "size_bytes": _attachment_size(part),
                    }
                )
                continue

            content_type = _safe_content_type(part)
            if content_type not in ("text/plain", "text/html"):
                continue
            content = _decode_text_part(part)
            if content_type == "text/plain":
                plain_chunks.append(content)
            else:
                html_chunks.append(content)
        except Exception:
            # A malformed MIME part should not prevent analysis of other parts.
            continue

    plain_body = "\n".join(plain_chunks)
    html_body = "\n".join(html_chunks)
    if not headers and not plain_body.strip() and not html_body.strip():
        raise ValueError("No meaningful email content could be parsed.")

    metadata = {field: values[field] for field in _TEXT_FIELDS}
    return {
        **metadata,
        "metadata": metadata,
        "raw_headers": headers,
        "plain_body": plain_body,
        "html_body": html_body,
        "attachments": attachments,
    }


def _parse_email_bytes(raw_bytes: bytes) -> dict[str, Any]:
    try:
        msg = message_from_bytes(raw_bytes, policy=policy.default)
        return normalize_email(msg)
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("Email input could not be parsed.") from exc


def _safe_content_type(part: Message) -> str:
    try:
        return part.get_content_type().lower()
    except Exception:
        return "application/octet-stream"


def _attachment_size(part: Message) -> int:
    """Return attachment byte length without interpreting or persisting content."""
    try:
        payload = part.get_payload(decode=True)
        if isinstance(payload, bytes):
            return len(payload)
        if isinstance(payload, str):
            charset = part.get_content_charset() or "utf-8"
            try:
                return len(payload.encode(charset, errors="replace"))
            except (LookupError, UnicodeError):
                return len(payload.encode("utf-8", errors="replace"))
        if isinstance(payload, list):
            return 0
    except Exception:
        pass
    return 0


def _decode_text_part(part: Message) -> str:
    """Decode a text body with a declared charset and UTF-8/Latin-1 fallbacks."""
    try:
        content = part.get_content()
        if isinstance(content, str):
            return content
        if isinstance(content, bytes):
            payload = content
        else:
            payload = None
    except Exception:
        payload = None

    if payload is None:
        try:
            decoded_payload = part.get_payload(decode=True)
        except Exception:
            decoded_payload = None
        if isinstance(decoded_payload, bytes):
            payload = decoded_payload
        else:
            try:
                raw_payload = part.get_payload()
            except Exception:
                raw_payload = ""
            if isinstance(raw_payload, bytes):
                payload = raw_payload
            elif isinstance(raw_payload, str):
                return raw_payload
            else:
                return ""

    charsets: list[str] = []
    try:
        declared_charset = part.get_content_charset()
    except Exception:
        declared_charset = None
    if declared_charset:
        charsets.append(declared_charset)
    charsets.extend(("utf-8", "latin-1"))
    for charset in charsets:
        try:
            return payload.decode(charset, errors="replace")
        except (LookupError, UnicodeError):
            continue
    return payload.decode("utf-8", errors="replace")
