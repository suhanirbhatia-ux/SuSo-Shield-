"""FastAPI application entry point for SuSo Shield."""

import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.errors import AppError
from app.routes.analyze import router as analyze_router
from app.routes.reports import router as reports_router
from app.routers.extension import router as extension_router
from app.routers.inbox import router as inbox_router
from app.store import get_store

load_dotenv()

logger = logging.getLogger(__name__)


app = FastAPI(title="SuSo Shield API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://suso-shield.onrender.com",
        *([os.environ["EXTENSION_ORIGIN"]] if os.environ.get("EXTENSION_ORIGIN") else []),
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def initialize_analysis_store() -> None:
    get_store().purge_expired()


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
    if any(
        error.get("type") == "string_too_short"
        and tuple(error.get("loc", ())) == ("body", "raw_email")
        for error in exc.errors()
    ):
        return JSONResponse(
            status_code=400,
            content={"error": {"code": "EMPTY_INPUT", "message": "The pasted email is empty."}},
        )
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


app.include_router(analyze_router)
app.include_router(reports_router)
app.include_router(extension_router)
app.include_router(inbox_router)
