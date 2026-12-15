import pytest

from app.modules.email_parser import parse_raw_email, parse_uploaded_email


def test_parses_headers_and_preserves_repeated_headers() -> None:
    raw_email = (
        "From: =?UTF-8?Q?Jos=C3=A9?= <jose@example.com>\r\n"
        "To: recipient@example.org\r\n"
        "Subject: =?UTF-8?B?Q2Fmw6k=?=\r\n"
        "Received: by mx1.example.com\r\n"
        "Received: by mx2.example.com\r\n"
        "Date: Tue, 15 Dec 2026 10:30:00 +0000\r\n"
        "\r\nHello\r\n"
    )

    parsed = parse_raw_email(raw_email)

    assert parsed["sender"] == "José <jose@example.com>"
    assert parsed["subject"] == "Café"
    assert parsed["metadata"] == {
        "sender": parsed["sender"],
        "recipient": "recipient@example.org",
        "subject": "Café",
        "date": "Tue, 15 Dec 2026 10:30:00 +0000",
    }
    assert parsed["raw_headers"]["received"] == [
        "by mx1.example.com",
        "by mx2.example.com",
    ]
    assert parsed["plain_body"] == "Hello\r\n"


def test_headerless_body_is_accepted_with_null_metadata() -> None:
    parsed = parse_raw_email("This is a body with no headers.")

    assert parsed["raw_headers"] == {}
    assert parsed["sender"] is None
    assert parsed["recipient"] is None
    assert parsed["subject"] is None
    assert parsed["date"] is None
    assert parsed["plain_body"] == "This is a body with no headers."


def test_multipart_attachment_records_metadata_and_skips_content() -> None:
    raw_email = (
        "From: sender@example.com\r\n"
        "Content-Type: multipart/mixed; boundary=sample-boundary\r\n"
        "\r\n"
        "--sample-boundary\r\n"
        "Content-Type: text/plain; charset=utf-8\r\n"
        "\r\nVisible message text\r\n"
        "--sample-boundary\r\n"
        "Content-Type: application/octet-stream; name=notes.txt\r\n"
        "Content-Disposition: attachment; filename=notes.txt\r\n"
        "Content-Transfer-Encoding: base64\r\n"
        "\r\nYXR0YWNobWVudCBzZWNyZXQ=\r\n"
        "--sample-boundary--\r\n"
    )

    parsed = parse_raw_email(raw_email)

    assert parsed["plain_body"].strip() == "Visible message text"
    assert "attachment secret" not in parsed["plain_body"]
    assert parsed["attachments"] == [
        {
            "filename": "notes.txt",
            "content_type": "application/octet-stream",
            "size_bytes": len(b"attachment secret"),
        }
    ]


def test_html_only_message_is_extracted() -> None:
    parsed = parse_raw_email(
        "Content-Type: text/html; charset=utf-8\r\n\r\n"
        "<p>Click <a href=\"https://example.com\">here</a></p>"
    )

    assert parsed["plain_body"] == ""
    assert parsed["html_body"] == '<p>Click <a href="https://example.com">here</a></p>'


def test_unknown_charset_falls_back_to_utf8() -> None:
    raw_email = (
        b"Content-Type: text/plain; charset=x-unknown-charset\r\n\r\n"
        b"caf\xc3\xa9"
    )

    parsed = parse_uploaded_email(raw_email, "message.eml")

    assert parsed["plain_body"] == "café"


def test_corrupt_body_bytes_are_replaced_instead_of_crashing() -> None:
    parsed = parse_uploaded_email(
        b"Subject: corrupt sample\r\n\r\n\xff\xfe", "corrupt.eml"
    )

    assert parsed["subject"] == "corrupt sample"
    assert "\ufffd" in parsed["plain_body"]


def test_upload_and_paste_share_identical_normalization() -> None:
    raw_email = (
        "From: sender@example.com\r\n"
        "To: recipient@example.org\r\n"
        "Subject: shared path\r\n"
        "Received: by mx.example.com\r\n"
        "\r\nSame input through both paths."
    )

    assert parse_uploaded_email(raw_email.encode("utf-8"), "same.eml") == parse_raw_email(
        raw_email
    )


def test_empty_or_unparseable_input_raises_value_error() -> None:
    with pytest.raises(ValueError):
        parse_uploaded_email(b"", "empty.eml")
