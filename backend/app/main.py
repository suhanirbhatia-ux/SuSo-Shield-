"""FastAPI application entry point for SuSo Shield."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.schemas import (
    AnalysisResponse,
    AuthResult,
    EmailMetadata,
    HeadersAnalysis,
    RoutingResult,
)

logger = logging.getLogger(__name__)


class AppError(Exception):
    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)


app = FastAPI(title="SuSo Shield API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "VALIDATION_ERROR", "message": "Request validation failed."}},
    )


@app.exception_handler(StarletteHTTPException)
async def http_error_handler(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    code = "REPORT_NOT_FOUND" if exc.status_code == 404 else "INTERNAL_SERVER_ERROR"
    message = "Not found." if exc.status_code == 404 else "Request failed."
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": code, "message": message}},
        headers=exc.headers,
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled request error", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An internal server error occurred.",
            }
        },
    )


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/dev/mock-analysis", response_model=AnalysisResponse)
async def temporary_mock_analysis() -> AnalysisResponse:
    """TEMPORARY Phase 1 fixture endpoint; remove in Phase 7."""
    return AnalysisResponse(
        analysis_id="phase1-mock",
        created_at="2026-12-15T00:00:00Z",
        email=EmailMetadata(
            sender="sender@example.com",
            recipient="recipient@example.org",
            subject="Sample message",
            date="Mon, 15 Dec 2026 00:00:00 +0000",
        ),
        risk_score=0,
        risk_level="LOW",
        summary="Temporary Phase 1 mock response.",
        headers=HeadersAnalysis(
            spf=AuthResult(status="NOT_VERIFIED", source="UNAVAILABLE", details="No trusted receiver result is available."),
            dkim=AuthResult(status="NOT_VERIFIED", source="UNAVAILABLE", details="No trusted receiver result is available."),
            dmarc=AuthResult(status="NOT_VERIFIED", source="UNAVAILABLE", details="No trusted receiver result is available."),
            routing=RoutingResult(status="NOT_FOUND", details="Routing analysis is not implemented yet."),
        ),
        limitations=["Temporary mock data; no email has been analyzed."],
    )
