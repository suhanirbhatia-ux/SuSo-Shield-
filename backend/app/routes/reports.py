"""Forensic report download route."""

from fastapi import APIRouter
from fastapi.responses import Response

from app.errors import AppError
from app.modules.report_generator import generate_pdf_report
from app.routes.analyze import ANALYSIS_STORE


router = APIRouter()


@router.get("/api/report/{analysis_id}")
async def download_report(analysis_id: str) -> Response:
    analysis = ANALYSIS_STORE.get(analysis_id)
    if analysis is None:
        raise AppError(404, "REPORT_NOT_FOUND", "The requested report was not found.")

    pdf_bytes = generate_pdf_report(analysis)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="SuSoShield_Report_{analysis_id}.pdf"'
        },
    )
