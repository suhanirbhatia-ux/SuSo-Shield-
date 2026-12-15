from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.testclient import TestClient

from app.main import app, validation_error_handler
from app.schemas import TextAnalysisRequest


def test_health_check() -> None:
    response = TestClient(app).get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_frontend_origin_cors_preflight() -> None:
    response = TestClient(app).options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "x-checkpoint",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "GET" in response.headers["access-control-allow-methods"]
    assert "x-checkpoint" in response.headers["access-control-allow-headers"]


def test_temporary_mock_matches_response_schema() -> None:
    response = TestClient(app).get("/api/dev/mock-analysis")
    assert response.status_code == 200
    body = response.json()
    assert body["analysis_id"] == "phase1-mock"
    assert body["risk_level"] == "LOW"
    assert body["headers"]["spf"]["status"] == "NOT_VERIFIED"


def test_validation_error_uses_generic_envelope() -> None:
    probe = FastAPI()
    probe.add_exception_handler(RequestValidationError, validation_error_handler)

    @probe.post("/probe")
    async def validate_payload(payload: TextAnalysisRequest) -> dict[str, bool]:
        return {"ok": True}

    response = TestClient(probe).post("/probe", json={"raw_email": 3})
    assert response.status_code == 422
    assert response.json() == {
        "error": {"code": "VALIDATION_ERROR", "message": "Request validation failed."}
    }
