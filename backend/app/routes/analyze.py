"""Analysis endpoints and the shared offline email-analysis pipeline."""

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, File, UploadFile

from app.errors import AppError
from app.modules.content_analyzer import analyze_content
from app.modules.email_parser import parse_raw_email, parse_uploaded_email
from app.modules.header_analyzer import analyze_headers
from app.modules.risk_engine import calculate_risk
from app.modules.url_analyzer import analyze_urls
from app.schemas import AnalysisResponse, EmailMetadata, TextAnalysisRequest


router = APIRouter()
ANALYSIS_STORE: dict[str, AnalysisResponse] = {}
MAX_UPLOAD_BYTES = 5_242_880


def _run_pipeline(parsed_email: dict[str, Any]) -> AnalysisResponse:
    """Run each analyzer once, assemble the frozen response, and cache it."""
    header_results = analyze_headers(parsed_email)
    url_findings = analyze_urls(parsed_email)
    content_findings = analyze_content(parsed_email)
    risk = calculate_risk(header_results, url_findings, content_findings, parsed_email)

    analysis = AnalysisResponse(
        analysis_id=uuid4().hex[:12],
        created_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        email=EmailMetadata(**parsed_email["metadata"]),
        risk_score=risk["risk_score"],
        risk_level=risk["risk_level"],
        summary=risk["summary"],
        headers=header_results,
        urls=url_findings,
        content_findings=content_findings,
        reasons=risk["reasons"],
        limitations=risk["limitations"],
    )
    ANALYSIS_STORE[analysis.analysis_id] = analysis
    return analysis


def analyze_uploaded_email(file_bytes: bytes, filename: str) -> AnalysisResponse:
    try:
        parsed_email = parse_uploaded_email(file_bytes, filename)
    except ValueError as exc:
        raise AppError(400, "INVALID_EMAIL", "The email could not be parsed.") from exc
    return _run_pipeline(parsed_email)


def analyze_pasted_email(raw_email: str) -> AnalysisResponse:
    try:
        parsed_email = parse_raw_email(raw_email)
    except ValueError as exc:
        raise AppError(400, "INVALID_EMAIL", "The email could not be parsed.") from exc
    return _run_pipeline(parsed_email)


@router.post("/api/analyze/upload", response_model=AnalysisResponse)
async def analyze_upload(file: UploadFile = File(...)) -> AnalysisResponse:
    filename = file.filename or ""
    if not filename.lower().endswith(".eml"):
        raise AppError(415, "UNSUPPORTED_FILE_TYPE", "Only .eml files are supported.")

    file_bytes = await file.read()
    if not file_bytes:
        raise AppError(400, "EMPTY_INPUT", "The uploaded email is empty.")
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise AppError(413, "FILE_TOO_LARGE", "The uploaded file exceeds the 5 MB limit.")
    return analyze_uploaded_email(file_bytes, filename)


@router.post("/api/analyze/text", response_model=AnalysisResponse)
async def analyze_text(payload: TextAnalysisRequest) -> AnalysisResponse:
    raw_email = payload.raw_email
    if not raw_email.strip():
        raise AppError(400, "EMPTY_INPUT", "The pasted email is empty.")
    return analyze_pasted_email(raw_email)
