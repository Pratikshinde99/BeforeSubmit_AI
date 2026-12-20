from __future__ import annotations

from enum import Enum
from typing import Literal, Optional, Union
from pydantic import BaseModel, Field, ConfigDict


class LanguageCode(str, Enum):
    EN = "en"
    MR = "mr"
    HI = "hi"


class DocumentType(str, Enum):
    APPLICATION_DRAFT = "application_draft"
    SSC_MARKSHEET = "ssc_marksheet"
    HSC_MARKSHEET = "hsc_marksheet"
    DOMICILE_SUMMARY = "domicile_summary"
    INCOME_SUMMARY = "income_summary"
    FAMILY_UNDERTAKING = "family_undertaking"
    CAP_ADMISSION_SUMMARY = "cap_admission_summary"
    UNKNOWN = "unknown"


class ExtractionStatus(str, Enum):
    OK = "ok"
    UNREADABLE = "unreadable"
    ERROR = "error"


class CheckStatus(str, Enum):
    PASS = "PASS"
    FIX = "FIX"
    REVIEW = "REVIEW"


class CheckID(str, Enum):
    SSC_HSC = "SSC_HSC"
    DOMICILE = "DOMICILE"
    INCOME_PERIOD = "INCOME_PERIOD"
    INCOME_LIMIT = "INCOME_LIMIT"
    FAMILY_UNDERTAKING = "FAMILY_UNDERTAKING"
    CAP_REQUIRED = "CAP_REQUIRED"
    NAME_VARIATION = "NAME_VARIATION"


# Schema passed to Gemini for single-document structured extraction
class GeminiExtractedField(BaseModel):
    key: Literal[
        "name",
        "academic_year",
        "financial_year",
        "annual_income_inr",
        "domicile_state",
        "beneficiaries",
        "admission_route",
        "program",
        "application_type",
        "exam",
        "exam_year",
        "exam_status",
        "declaration",
        "admission_status",
    ]
    value: Optional[Union[str, int, float]] = None
    page: int = Field(ge=1, default=1)
    evidence_quote: Optional[str] = None


class GeminiExtractionResponse(BaseModel):
    doc_type: DocumentType
    readable: bool = True
    fields: list[GeminiExtractedField] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class GeminiBatchDocResult(BaseModel):
    doc_id: str
    doc_type: DocumentType
    readable: bool = True
    fields: list[GeminiExtractedField] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class GeminiBatchExtractionResponse(BaseModel):
    documents: list[GeminiBatchDocResult] = Field(default_factory=list)


class ExtractedField(BaseModel):
    key: str
    value: Optional[Union[str, int, float]] = None
    page: int = Field(ge=1, default=1)
    evidence_quote: Optional[str] = None


class ExtractedDocument(BaseModel):
    doc_id: str
    filename: str
    doc_type: DocumentType
    extraction_status: ExtractionStatus
    fields: list[ExtractedField] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class EvidenceRef(BaseModel):
    doc_id: str
    filename: Optional[str] = None
    page: int = Field(ge=1, default=1)
    quote: str


class Finding(BaseModel):
    check_id: CheckID
    status: CheckStatus
    observed: str
    expected: str
    evidence: list[EvidenceRef] = Field(default_factory=list)
    source_url: str
    rule_version: str
    action_key: str


class LocalizedItem(BaseModel):
    check_id: CheckID
    title: str
    explanation: str
    action: str


class StatusCounts(BaseModel):
    pass_count: int = Field(alias="pass", default=0)
    fix: int = 0
    review: int = 0
    total: int = 0

    model_config = ConfigDict(populate_by_name=True)


class PreflightResult(BaseModel):
    run_id: str
    scheme_id: str
    scheme_name: str
    scope: str
    checks: list[Finding]
    counts: StatusCounts
    language: LanguageCode
    localized: list[LocalizedItem]
    documents: list[ExtractedDocument] = Field(default_factory=list)
    disclaimer: str
    model_used: str
    processing_warnings: list[str] = Field(default_factory=list)


class LocalizeRequest(BaseModel):
    checks: list[Finding]
    language: LanguageCode


class LocalizeResponse(BaseModel):
    language: LanguageCode
    localized: list[LocalizedItem]
    disclaimer: str
    warnings: list[str] = Field(default_factory=list)


class AssistantTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1200)


class AskCheckRequest(BaseModel):
    scheme_id: str
    language: LanguageCode = LanguageCode.EN
    question: str = Field(min_length=1, max_length=600)
    focus_check_id: Optional[CheckID] = None
    checks: list[Finding] = Field(min_length=1, max_length=10)
    history: list[AssistantTurn] = Field(default_factory=list, max_length=8)


class AskCheckResponse(BaseModel):
    answer: str
    referenced_checks: list[CheckID] = Field(default_factory=list)
    tool_called: bool = False
    suggested_followups: list[str] = Field(default_factory=list)
    language: LanguageCode
    model_used: str
    advisory_note: str
