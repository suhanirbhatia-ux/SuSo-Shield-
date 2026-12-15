from io import BytesIO

from fastapi.testclient import TestClient
from pypdf import PdfReader

from app.main import app
from app.modules.report_generator import generate_report
from app.routes.analyze import analyze_pasted_email
from app.routes import reports as report_routes


CLIENT = TestClient(app)
SECTION_TITLES = (
    "1. Project name",
    "2. Analysis ID",
    "3. Timestamp",
    "4. Email metadata",
    "5. Risk score",
    "6. Risk level",
    "7. Summary",
    "8. SPF",
    "9. DKIM",
    "10. DMARC",
    "11. Routing findings",
    "12. URL findings",
    "13. Content findings",
    "14. Explainable reasons",
    "15. Limitations",
    "16. Automated assessment disclaimer",
)


def test_report_is_a4_pdf_with_all_ordered_section_titles() -> None:
    analysis = analyze_pasted_email(
        "From: sender@example.test\r\n"
        "To: recipient@example.test\r\n"
        "Subject: Report test\r\n"
        "\r\nHello.\r\n"
    )

    pdf_bytes = generate_report(analysis)

    assert pdf_bytes.startswith(b"%PDF-")
    extracted_text = "\n".join(page.extract_text() or "" for page in PdfReader(BytesIO(pdf_bytes)).pages)
    offsets = [extracted_text.index(title) for title in SECTION_TITLES]
    assert offsets == sorted(offsets)
    assert "This report is an automated risk indicator, not definitive proof of phishing." in extracted_text


def test_report_handles_untrusted_markup_in_email_body() -> None:
    analysis = analyze_pasted_email(
        "From: sender@example.test\r\n"
        "Subject: Markup test\r\n"
        "Content-Type: text/plain; charset=utf-8\r\n"
        "\r\nLiteral input: <b>bold</b> & <script>alert(1)</script>\r\n"
    )

    assert generate_report(analysis).startswith(b"%PDF-")


def test_report_endpoint_has_pdf_headers_and_content_disposition() -> None:
    analysis = analyze_pasted_email("Subject: Endpoint test\r\n\r\nHi.\r\n")

    response = CLIENT.get(f"/api/report/{analysis.analysis_id}")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"] == (
        f'attachment; filename="SuSoShield_Report_{analysis.analysis_id}.pdf"'
    )
    assert response.content.startswith(b"%PDF-")


def test_report_generation_failure_returns_generic_error(monkeypatch) -> None:
    analysis = analyze_pasted_email("Subject: Failure test\r\n\r\nHi.\r\n")

    def fail(_analysis):
        raise RuntimeError("private renderer detail")

    monkeypatch.setattr(report_routes, "generate_report", fail)
    client = TestClient(app, raise_server_exceptions=False)
    response = client.get(f"/api/report/{analysis.analysis_id}")

    assert response.status_code == 500
    assert response.json() == {
        "error": {
            "code": "INTERNAL_SERVER_ERROR",
            "message": "An internal server error occurred.",
        }
    }
    assert "private renderer detail" not in response.text
