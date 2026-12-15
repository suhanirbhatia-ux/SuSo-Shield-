"""Mailbox scan endpoint."""

from fastapi import APIRouter
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.errors import AppError
from app.routes.analyze import _run_pipeline
from app.schemas import AnalysisResponse
from app.services.email_adapter import adapt_email_payload
from app.services.mailbox import (
    MailboxAuthenticationError,
    MailboxConfigurationError,
    MailboxConnectionError,
    MailboxTimeoutError,
    fetch_recent_emails,
)


router = APIRouter()


class InboxScanRequest(BaseModel):
    limit: int = Field(default=10, ge=1, le=50)


@router.post("/inbox/scan", response_model=list[AnalysisResponse])
async def scan_inbox(payload: InboxScanRequest) -> list[AnalysisResponse]:
    try:
        emails = await run_in_threadpool(fetch_recent_emails, payload.limit)
    except MailboxConfigurationError as exc:
        raise AppError(503, "MAILBOX_NOT_CONFIGURED", "Mailbox settings are incomplete.") from exc
    except MailboxAuthenticationError as exc:
        raise AppError(502, "MAILBOX_AUTHENTICATION_FAILED", "The mailbox rejected the configured credentials.") from exc
    except MailboxTimeoutError as exc:
        raise AppError(504, "MAILBOX_TIMEOUT", "The mailbox request timed out.") from exc
    except MailboxConnectionError as exc:
        raise AppError(502, "MAILBOX_CONNECTION_FAILED", "The mailbox could not be reached or read.") from exc

    results: list[AnalysisResponse] = []
    for email_payload in emails:
        normalized = adapt_email_payload(email_payload)
        results.append(_run_pipeline(normalized))
    return results
