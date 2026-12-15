"""Create ordered A4 forensic reports with ReportLab Platypus.

All dynamic values pass through ``xml.sax.saxutils.escape`` before they enter a
Paragraph. URL values are displayed only as text and are never made clickable.
"""

from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.schemas import AnalysisResponse


DISCLAIMER = "This report is an automated risk indicator, not definitive proof of phishing."


def generate_report(analysis_result: AnalysisResponse) -> bytes:
    """Render the analysis response into an in-memory A4 PDF."""
    buffer = BytesIO()
    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="SuSo Shield Forensic Report",
        author="SuSo Shield",
    )
    base = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle", parent=base["Title"], fontName="Helvetica-Bold", fontSize=20,
        leading=25, textColor=colors.HexColor("#14304A"), alignment=TA_LEFT, spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "ReportSection", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=11,
        leading=14, textColor=colors.HexColor("#14304A"), spaceBefore=7, spaceAfter=5,
        keepWithNext=True,
    )
    body_style = ParagraphStyle(
        "ReportBody", parent=base["BodyText"], fontName="Helvetica", fontSize=8.5,
        leading=11, splitLongWords=1, wordWrap="CJK",
    )
    small_style = ParagraphStyle(
        "ReportSmall", parent=body_style, fontSize=7.5, leading=9.5,
    )
    story: list[object] = []

    def p(value: object, style: ParagraphStyle = body_style) -> Paragraph:
        return Paragraph(escape(str(value)), style)

    def add_section(number: int, title: str) -> None:
        story.append(Paragraph(f"{number}. {title}", section_style))

    def make_table(rows: list[list[object]], widths: list[float]) -> Table:
        table = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8EEF4")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#14304A")),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                    ("LEADING", (0, 0), (-1, -1), 9.5),
                    ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#B8C5D1")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 5),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        return table

    # 1. Project name
    story.append(Paragraph("1. Project name", title_style))
    story.append(p("SuSo Shield"))
    story.append(Spacer(1, 4))

    # 2. Analysis ID
    add_section(2, "Analysis ID")
    story.append(p(analysis_result.analysis_id))

    # 3. Timestamp
    add_section(3, "Timestamp")
    story.append(p(analysis_result.created_at))

    # 4. Email metadata
    add_section(4, "Email metadata")
    metadata_rows = [[p("Field", small_style), p("Value", small_style)]]
    for label, value in (
        ("Sender", analysis_result.email.sender),
        ("Recipient", analysis_result.email.recipient),
        ("Subject", analysis_result.email.subject),
        ("Date", analysis_result.email.date),
    ):
        display_value = value if value is not None else "Not available"
        metadata_rows.append([p(label, small_style), p(display_value, small_style)])
    story.append(make_table(metadata_rows, [38 * mm, 136 * mm]))

    # 5. Risk score
    add_section(5, "Risk score")
    story.append(p(f"{analysis_result.risk_score}/100"))

    # 6. Risk level
    add_section(6, "Risk level")
    story.append(p(analysis_result.risk_level))

    # 7. Summary
    add_section(7, "Summary")
    story.append(p(analysis_result.summary))

    # 8-10. Authentication results
    for section_number, field_name in ((8, "spf"), (9, "dkim"), (10, "dmarc")):
        add_section(section_number, field_name.upper())
        auth = getattr(analysis_result.headers, field_name)
        rows = [
            [p("Status", small_style), p("Source", small_style), p("Details", small_style)],
            [p(auth.status, small_style), p(auth.source, small_style), p(auth.details, small_style)],
        ]
        story.append(make_table(rows, [32 * mm, 36 * mm, 106 * mm]))

    # 11. Routing findings
    add_section(11, "Routing findings")
    routing = analysis_result.headers.routing
    route_rows: list[list[object]] = [
        [p("Status", small_style), p("Details", small_style)],
        [p(routing.status, small_style), p(routing.details, small_style)],
    ]
    route_rows.extend(
        [[p("Finding", small_style), p(finding, small_style)] for finding in routing.findings]
    )
    if not routing.findings:
        route_rows.append([p("Findings", small_style), p("None detected", small_style)])
    story.append(make_table(route_rows, [38 * mm, 136 * mm]))

    # 12. URL findings. URL and evidence values are escaped plain text, never links.
    add_section(12, "URL findings")
    if analysis_result.urls:
        url_rows: list[list[object]] = [[
            p("Finding ID", small_style), p("URL", small_style), p("Domain", small_style),
            p("Type / severity", small_style), p("Description and evidence", small_style),
            p("Redirect", small_style),
        ]]
        for finding in analysis_result.urls:
            url_rows.append([
                p(finding.finding_id, small_style),
                p(finding.url, small_style),
                p(finding.domain or "Not available", small_style),
                p(f"{finding.finding_type} / {finding.severity}", small_style),
                p(f"{finding.description}<br/><b>Evidence:</b> {finding.evidence}", small_style),
                p(finding.redirect_status, small_style),
            ])
        story.append(make_table(url_rows, [27 * mm, 35 * mm, 22 * mm, 28 * mm, 45 * mm, 17 * mm]))
    else:
        story.append(p("None detected"))

    # 13. Content findings
    add_section(13, "Content findings")
    if analysis_result.content_findings:
        content_rows: list[list[object]] = [[
            p("Finding ID", small_style), p("Type / severity", small_style),
            p("Description", small_style), p("Evidence", small_style),
        ]]
        for finding in analysis_result.content_findings:
            content_rows.append([
                p(finding.finding_id, small_style),
                p(f"{finding.finding_type} / {finding.severity}", small_style),
                p(finding.description, small_style),
                p(finding.evidence, small_style),
            ])
        story.append(make_table(content_rows, [30 * mm, 38 * mm, 55 * mm, 51 * mm]))
    else:
        story.append(p("None detected"))

    # 14. Explainable reasons
    add_section(14, "Explainable reasons")
    for reason in analysis_result.reasons or ["None detected"]:
        story.append(p(f"- {reason}"))

    # 15. Limitations
    add_section(15, "Limitations")
    for limitation in analysis_result.limitations or ["None detected"]:
        story.append(p(f"- {limitation}"))

    # 16. Automated assessment disclaimer
    add_section(16, "Automated assessment disclaimer")
    story.append(p(DISCLAIMER))

    document.build(story)
    return buffer.getvalue()
