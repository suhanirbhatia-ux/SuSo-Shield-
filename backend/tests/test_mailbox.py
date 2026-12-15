from email import message_from_string, policy

from fastapi.testclient import TestClient

from app.main import app
from app.routers import inbox as inbox_routes
from app.services import mailbox as mailbox_service
from app.services.mailbox import MailboxAuthenticationError, MailboxTimeoutError


CLIENT = TestClient(app)


class FakeMessage:
    def __init__(self, raw: str) -> None:
        self.obj = message_from_string(raw, policy=policy.default)


class FakeMailbox:
    def __init__(self, messages) -> None:
        self.messages = messages
        self.fetch_options = None

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def login(self, _username, _password):
        return self

    def fetch(self, **kwargs):
        self.fetch_options = kwargs
        return iter(self.messages)


def test_mailbox_fetches_recent_emails_read_only_and_parses_them(monkeypatch) -> None:
    raw = (
        "From: sender@example.test\r\n"
        "To: reader@example.test\r\n"
        "Subject: Notice\r\n"
        "Content-Type: text/plain; charset=utf-8\r\n\r\n"
        "Review https://example.test/account"
    )
    fake_mailbox = FakeMailbox([FakeMessage(raw)])
    monkeypatch.setenv("IMAP_HOST", "imap.example.test")
    monkeypatch.setenv("IMAP_USER", "reader@example.test")
    monkeypatch.setenv("IMAP_APP_PASSWORD", "private-test-secret")
    monkeypatch.setattr(mailbox_service, "MailBox", lambda *_args, **_kwargs: fake_mailbox)

    messages = mailbox_service.fetch_recent_emails(3)

    assert len(messages) == 1
    assert messages[0]["subject"] == "Notice"
    assert messages[0]["sender"] == "sender@example.test"
    assert messages[0]["links"] == ["https://example.test/account"]
    assert "Subject: Notice" in messages[0]["raw_rfc822"]
    assert fake_mailbox.fetch_options == {"limit": 3, "reverse": True, "mark_seen": False}


def test_mailbox_requires_all_credentials(monkeypatch) -> None:
    monkeypatch.delenv("IMAP_HOST", raising=False)
    monkeypatch.delenv("IMAP_USER", raising=False)
    monkeypatch.delenv("IMAP_APP_PASSWORD", raising=False)

    response = CLIENT.post("/inbox/scan", json={"limit": 1})

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "MAILBOX_NOT_CONFIGURED"


def test_inbox_scan_runs_emails_through_existing_response_schema(monkeypatch) -> None:
    monkeypatch.setattr(
        inbox_routes,
        "fetch_recent_emails",
        lambda _limit: [
            {
                "subject": "Lunch plans",
                "sender": "alice@example.test",
                "body": "See you soon.",
                "links": [],
                "headers": {"to": ["bob@example.test"]},
                "raw_rfc822": "From: alice@example.test",
            }
        ],
    )

    response = CLIENT.post("/inbox/scan", json={"limit": 1})

    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert response.json()[0]["email"] == {
        "sender": "alice@example.test",
        "recipient": "bob@example.test",
        "subject": "Lunch plans",
        "date": None,
    }
    assert set(response.json()[0]) == {
        "analysis_id", "created_at", "email", "risk_score", "risk_level", "summary",
        "headers", "urls", "content_findings", "reasons", "limitations",
    }


def test_inbox_scan_maps_auth_and_timeout_errors(monkeypatch) -> None:
    for exception, expected_status, expected_code in (
        (MailboxAuthenticationError, 502, "MAILBOX_AUTHENTICATION_FAILED"),
        (MailboxTimeoutError, 504, "MAILBOX_TIMEOUT"),
    ):
        def fail(_limit, error=exception):
            raise error("credentials or host details must stay private")

        monkeypatch.setattr(inbox_routes, "fetch_recent_emails", fail)
        response = CLIENT.post("/inbox/scan", json={"limit": 2})
        assert response.status_code == expected_status
        assert response.json()["error"]["code"] == expected_code
        assert "private" not in response.text
