"""Frozen API response and request schemas for SuSo Shield."""

from typing import Literal

from pydantic import BaseModel, Field


AuthStatus = Literal["PASS", "FAIL", "NOT_FOUND", "NOT_VERIFIED", "ERROR"]
AuthSource = Literal["TRUSTED_RECEIVER", "UPLOADED_HEADER", "UNAVAILABLE"]
RoutingStatus = Literal["NORMAL", "REVIEW", "NOT_FOUND", "ERROR"]
Severity = Literal["LOW", "MEDIUM", "HIGH"]
RiskLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
RedirectStatus = Literal["NOT_CHECKED_OFFLINE", "OFFLINE_FIXTURE", "UNVERIFIED"]


class TextAnalysisRequest(BaseModel):
    raw_email: str = Field(..., min_length=1)


class EmailMetadata(BaseModel):
    sender: str | None = None
    recipient: str | None = None
    subject: str | None = None
    date: str | None = None


class AuthResult(BaseModel):
    status: AuthStatus
    source: AuthSource
    details: str


class RoutingResult(BaseModel):
    status: RoutingStatus
    details: str
    findings: list[str] = Field(default_factory=list)


class HeadersAnalysis(BaseModel):
    spf: AuthResult
    dkim: AuthResult
    dmarc: AuthResult
    routing: RoutingResult


class UrlFinding(BaseModel):
    finding_id: str
    url: str
    domain: str | None = None
    finding_type: str
    severity: Severity
    description: str
    evidence: str
    redirect_status: RedirectStatus


class ContentFinding(BaseModel):
    finding_id: str
    finding_type: str
    severity: Severity
    description: str
    evidence: str


class AnalysisResponse(BaseModel):
    analysis_id: str
    created_at: str
    email: EmailMetadata
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    summary: str
    headers: HeadersAnalysis
    urls: list[UrlFinding] = Field(default_factory=list)
    content_findings: list[ContentFinding] = Field(default_factory=list)
    reasons: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
