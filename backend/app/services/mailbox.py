"""Read recent mailbox messages over IMAP without changing their seen state."""

from email import policy
import imaplib
import os
import socket
from typing import Any

from imap_tools import MailBox
from imap_tools.errors import ImapToolsError, MailboxLoginError

from app.modules.email_parser import parse_raw_email
from app.modules.url_analyzer import extract_urls


class MailboxConfigurationError(Exception):
    """Required mailbox configuration is missing."""


class MailboxAuthenticationError(Exception):
    """The IMAP server rejected the configured credentials."""


class MailboxTimeoutError(Exception):
    """An IMAP operation timed out."""


class MailboxConnectionError(Exception):
    """The mailbox could not be reached or read."""


def fetch_recent_emails(limit: int = 10) -> list[dict[str, Any]]:
    """Fetch the most recent messages and return raw plus analyzer-ready data."""
    host = os.environ.get("IMAP_HOST")
    username = os.environ.get("IMAP_USER")
    password = os.environ.get("IMAP_APP_PASSWORD")
    if not host or not username or not password:
        raise MailboxConfigurationError("Mailbox configuration is incomplete.")
    if limit < 1:
        raise ValueError("limit must be positive")

    messages: list[dict[str, Any]] = []
    try:
        with MailBox(host, timeout=15).login(username, password) as mailbox:
            for message in mailbox.fetch(limit=limit, reverse=True, mark_seen=False):
                raw_bytes = message.obj.as_bytes(policy=policy.SMTP)
                raw_rfc822 = raw_bytes.decode("utf-8", errors="replace")
                parsed = parse_raw_email(raw_rfc822)
                visible_body = "\n".join(
                    part for part in (parsed["plain_body"], parsed["html_body"]) if part
                )
                messages.append(
                    {
                        "raw_rfc822": raw_rfc822,
                        "subject": parsed.get("subject"),
                        "sender": parsed.get("sender"),
                        "body": visible_body,
                        "links": extract_urls(visible_body),
                        "headers": parsed["raw_headers"],
                    }
                )
    except MailboxLoginError as exc:
        raise MailboxAuthenticationError("The IMAP server rejected the configured credentials.") from exc
    except (socket.timeout, TimeoutError) as exc:
        raise MailboxTimeoutError("The IMAP server did not respond before the timeout.") from exc
    except (imaplib.IMAP4.error, OSError, ImapToolsError) as exc:
        raise MailboxConnectionError("The mailbox could not be reached or read.") from exc
    return messages
