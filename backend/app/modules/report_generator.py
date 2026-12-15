"""Generate a compact A4 PDF report from a completed analysis response."""

from io import BytesIO

from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

from app.schemas import AnalysisResponse


def generate_pdf_report(analysis: AnalysisResponse) -> bytes:
    """Render report text to PDF bytes entirely in memory."""
    buffer = BytesIO()
    pdf = Canvas(buffer, pagesize=A4, pageCompression=1)
    page_width, page_height = A4
    left = 48
    right = page_width - 48
    y = page_height - 52

    def write(text: str, *, font: str = "Helvetica", size: int = 10, gap: int = 5) -> None:
        nonlocal y
        pdf.setFont(font, size)
        for line in str(text).splitlines() or [""]:
            wrapped = simpleSplit(line, font, size, right - left)
            for fragment in wrapped or [""]:
                if y < 52:
                    pdf.showPage()
                    y = page_height - 52
                    pdf.setFont(font, size)
                pdf.drawString(left, y, fragment)
                y -= size + gap

    write("SuSo Shield Forensic Analysis", font="Helvetica-Bold", size=16, gap=10)
    write(f"Analysis ID: {analysis.analysis_id}")
    write(f"Created at: {analysis.created_at}")
    write(f"Risk: {analysis.risk_score}/100 ({analysis.risk_level})", font="Helvetica-Bold")
    write(f"Summary: {analysis.summary}", gap=10)

    write("Email metadata", font="Helvetica-Bold", size=12, gap=8)
    write(f"From: {analysis.email.sender or 'Not available'}")
    write(f"To: {analysis.email.recipient or 'Not available'}")
    write(f"Subject: {analysis.email.subject or 'Not available'}")
    write(f"Date: {analysis.email.date or 'Not available'}", gap=10)

    write("Authentication and routing", font="Helvetica-Bold", size=12, gap=8)
    for name in ("spf", "dkim", "dmarc"):
        result = getattr(analysis.headers, name)
        write(f"{name.upper()}: {result.status} ({result.source}) - {result.details}")
    routing = analysis.headers.routing
    write(f"Routing: {routing.status} - {routing.details}")
    for item in routing.findings:
        write(f"- {item}")
    write("", gap=5)

    write("URL findings", font="Helvetica-Bold", size=12, gap=8)
    if not analysis.urls:
        write("None detected.")
    for item in analysis.urls:
        write(f"{item.severity}: {item.finding_type} - {item.description}")
        write(f"URL: {item.url}")
        write(f"Evidence: {item.evidence}")
        write(f"Redirect status: {item.redirect_status}", gap=8)

    write("Content findings", font="Helvetica-Bold", size=12, gap=8)
    if not analysis.content_findings:
        write("None detected.")
    for item in analysis.content_findings:
        write(f"{item.severity}: {item.finding_type} - {item.description}")
        write(f"Evidence: {item.evidence}", gap=8)

    write("Reasons", font="Helvetica-Bold", size=12, gap=8)
    for reason in analysis.reasons or ["No configured phishing indicators were detected."]:
        write(f"- {reason}")

    write("Limitations", font="Helvetica-Bold", size=12, gap=8)
    for limitation in analysis.limitations:
        write(f"- {limitation}")

    pdf.save()
    return buffer.getvalue()
