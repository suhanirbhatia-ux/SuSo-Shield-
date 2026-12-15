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
from app.store import get_store


router = APIRouter()
MAX_UPLOAD_BYTES = 5_242_880


class _AnalysisStoreCompatibility:
    """Small dict-shaped adapter for callers that historically imported ANALYSIS_STORE."""

    def __getitem__(self, analysis_id: str) -> AnalysisResponse:
        analysis = get_store().get(analysis_id)
        if analysis is None:
            raise KeyError(analysis_id)
        return analysis

    def __setitem__(self, analysis_id: str, analysis: AnalysisResponse) -> None:
        get_store().put(analysis)

    def get(self, analysis_id: str, default=None):
        return get_store().get(analysis_id) or default

    def __len__(self) -> int:
        return get_store().count()

    def clear(self) -> None:
        get_store().purge_all()


ANALYSIS_STORE = _AnalysisStoreCompatibility()


def _run_pipeline(parsed_email: dict[str, Any]) -> AnalysisResponse:
    """Run each analyzer once, assemble the frozen response, and cache it."""
    header_results = analyze_headers(parsed_email)
    url_findings = analyze_urls(parsed_email)
    content_findings = analyze_content(parsed_email)
    risk = calculate_risk(header_results, url_findings, content_findings, parsed_email)

    limitations = list(risk["limitations"])
    prior_storage_limitation = "Reports are stored in memory and lost on restart."
    if prior_storage_limitation in limitations:
        limitations.remove(prior_storage_limitation)
    store = get_store()
    storage_limitation = (
        "Analysis results are kept in memory only and lost on restart."
        if store.mode == "memory"
        else f"Analysis results are stored locally on the server for {store.retention_hours} hours and then deleted; a report link stops working after that."
    )
    limitations.append(storage_limitation)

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
        limitations=limitations,
    )
    store.put(analysis)
    actual_storage_limitation = (
        "Analysis results are kept in memory only and lost on restart."
        if store.mode == "memory"
        else f"Analysis results are stored locally on the server for {store.retention_hours} hours and then deleted; a report link stops working after that."
    )
    if actual_storage_limitation != storage_limitation:
        analysis.limitations[-1] = actual_storage_limitation
        store.put(analysis)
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
