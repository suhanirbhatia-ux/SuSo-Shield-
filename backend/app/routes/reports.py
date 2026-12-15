"""Forensic report download route."""

import logging

from fastapi import APIRouter
from fastapi.responses import Response

from app.errors import AppError
from app.modules.report_generator import generate_report
from app.routes.analyze import ANALYSIS_STORE


router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/api/report/{analysis_id}")
async def get_report(analysis_id: str) -> Response:
    analysis = ANALYSIS_STORE.get(analysis_id)
    if analysis is None:
        raise AppError(404, "REPORT_NOT_FOUND", "The requested report was not found.")

    try:
        pdf_bytes = generate_report(analysis)
    except Exception as exc:
        logger.exception("PDF report generation failed")
        raise AppError(
            500,
            "INTERNAL_SERVER_ERROR",
            "An internal server error occurred.",
        ) from exc

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="SuSoShield_Report_{analysis_id}.pdf"'
        },
    )
