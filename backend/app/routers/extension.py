"""Email extension analysis endpoint."""

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict

from app.errors import AppError
from app.routes.analyze import _run_pipeline
from app.schemas import AnalysisResponse
from app.services.email_adapter import adapt_email_payload


router = APIRouter()


class ExtensionEmailRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subject: str | None = None
    sender: str | None = None
    body: str
    links: list[str]
    headers: str | dict[str, Any] | None = None


@router.post("/extension/analyze", response_model=AnalysisResponse)
async def analyze_extension_email(payload: ExtensionEmailRequest) -> AnalysisResponse:
    try:
        normalized = adapt_email_payload(payload.model_dump())
    except ValueError as exc:
        raise AppError(400, "INVALID_EMAIL", "The email could not be processed.") from exc
    return _run_pipeline(normalized)
