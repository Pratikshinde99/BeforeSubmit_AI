from __future__ import annotations

import asyncio
import logging
import os
import re
import uuid
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.assistant import answer_check_question
from backend.config import (
    ALLOWED_SAMPLE_SCENARIOS,
    GEMINI_MODEL,
    MAX_CONCURRENT_PREFLIGHTS,
    MAX_FILES,
    MAX_FILE_SIZE_BYTES,
    MAX_TOTAL_SIZE_BYTES,
    SUPPORTED_SCHEME_ID,
    SUPPORTED_SCHEME_IDS,
    get_gemini_api_key,
)
from backend.extraction import detect_mime_from_signature, extract_documents_batch
from backend.localization import get_disclaimer, localize_findings
from backend.schemas import (
    AskCheckRequest,
    AskCheckResponse,
    ExtractionStatus,
    LanguageCode,
    LocalizeRequest,
    LocalizeResponse,
    PreflightResult,
)
from backend.validator import (
    evaluate_documents,
    load_rule_reference_for_scheme,
    load_schemes_catalog,
)

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s - %(message)s",
)
logger = logging.getLogger("beforesubmit.api")

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
FIXTURES_DIR = BASE_DIR.parent / "tests" / "fixtures"

app = FastAPI(
    title="BeforeSubmit AI",
    description="Citizen-first scholarship preflight review service (synthetic demo)",
    version="0.1.0",
)

# Restrict CORS to localhost dev origins when running Vite separately
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

_preflight_semaphore = asyncio.Semaphore(MAX_CONCURRENT_PREFLIGHTS)


def _sanitize_filename(name: Optional[str], fallback: str) -> str:
    raw = Path(name or fallback).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", raw)
    return cleaned[:100] or fallback


@app.get("/api/health")
def health() -> dict[str, object]:
    """Return service status without exposing any secrets."""
    model_name = os.getenv("GEMINI_MODEL", GEMINI_MODEL)
    api_configured = bool(get_gemini_api_key())
    return {
        "status": "ok",
        "service": "beforesubmit-ai",
        "scheme_id": SUPPORTED_SCHEME_ID,
        "supported_schemes": list(SUPPORTED_SCHEME_IDS),
        "model": model_name,
        "api_configured": api_configured,
    }


@app.get("/api/schemes")
def list_schemes() -> dict[str, object]:
    """Return the catalog of supported Maharashtra MahaDBT student scholarship schemes."""
    return {"schemes": load_schemes_catalog()}


@app.get("/api/samples/{scenario}")
def list_sample_files(scenario: str) -> dict[str, object]:
    """List synthetic sample fixture filenames for optional one-click client upload testing."""
    if scenario not in ALLOWED_SAMPLE_SCENARIOS:
        raise HTTPException(status_code=404, detail="Unknown sample scenario.")
    scenario_dir = FIXTURES_DIR / scenario
    if not scenario_dir.is_dir():
        raise HTTPException(status_code=404, detail="Sample fixtures not found.")
    files = sorted(
        f.name
        for f in scenario_dir.iterdir()
        if f.is_file() and f.suffix.lower() in {".pdf", ".png", ".jpg", ".jpeg"}
    )
    return {"scenario": scenario, "files": files}


@app.get("/api/samples/{scenario}/{filename}")
def get_sample_file(scenario: str, filename: str) -> FileResponse:
    """Serve an individual synthetic test fixture file so the UI can submit real uploads."""
    if scenario not in ALLOWED_SAMPLE_SCENARIOS:
        raise HTTPException(status_code=404, detail="Unknown sample scenario.")
    safe_name = Path(filename).name
    if safe_name != filename or Path(safe_name).suffix.lower() not in {".pdf", ".png", ".jpg", ".jpeg"}:
        raise HTTPException(status_code=400, detail="Invalid fixture filename.")
    target = (FIXTURES_DIR / scenario / safe_name).resolve()
    if not target.is_file() or FIXTURES_DIR.resolve() not in target.parents:
        raise HTTPException(status_code=404, detail="Fixture file not found.")
    ext = target.suffix.lower()
    if ext == ".pdf":
        media_type = "application/pdf"
    elif ext in {".jpg", ".jpeg"}:
        media_type = "image/jpeg"
    else:
        media_type = "image/png"
    return FileResponse(target, media_type=media_type, filename=safe_name)


@app.post("/api/preflight", response_model=PreflightResult)
async def run_preflight(
    files: list[UploadFile] = File(...),
    scheme_id: str = Form(SUPPORTED_SCHEME_ID),
    language: LanguageCode = Form(LanguageCode.EN),
) -> PreflightResult:
    """Validate uploaded files, extract typed evidence with Gemini, run deterministic rules, and localize."""
    if scheme_id not in SUPPORTED_SCHEME_IDS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported scheme_id '{scheme_id}'.",
        )

    if not files:
        raise HTTPException(status_code=400, detail="Please upload at least one PDF, PNG, or JPEG document.")

    if len(files) > MAX_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Too many files uploaded ({len(files)}). Maximum allowed is {MAX_FILES}.",
        )

    uploads: list[tuple[str, str, bytes, str]] = []
    total_size = 0

    try:
        for idx, upload in enumerate(files, start=1):
            doc_id = f"doc_{idx}"
            safe_name = _sanitize_filename(upload.filename, f"upload_{idx}")
            data = await upload.read()

            if not data:
                raise HTTPException(status_code=400, detail=f"File '{safe_name}' is empty.")
            if len(data) > MAX_FILE_SIZE_BYTES:
                raise HTTPException(
                    status_code=400,
                    detail=f"File '{safe_name}' exceeds the {MAX_FILE_SIZE_BYTES // (1024 * 1024)} MB per-file limit.",
                )
            total_size += len(data)
            if total_size > MAX_TOTAL_SIZE_BYTES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Total upload size exceeds the {MAX_TOTAL_SIZE_BYTES // (1024 * 1024)} MB limit.",
                )

            detected_mime = detect_mime_from_signature(data, upload.content_type)
            if detected_mime is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"File '{safe_name}' is corrupt or not a valid PDF, PNG, or JPEG file.",
                )

            uploads.append((doc_id, safe_name, data, detected_mime))
    finally:
        for upload in files:
            try:
                await upload.close()
            except Exception:
                pass

    model_name = os.getenv("GEMINI_MODEL", GEMINI_MODEL)
    rules = load_rule_reference_for_scheme(scheme_id)

    try:
        async with _preflight_semaphore:
            extracted_docs = await asyncio.to_thread(
                extract_documents_batch,
                uploads,
                model_name,
            )
    finally:
        # Clear raw file byte references immediately after extraction
        uploads.clear()

    findings, counts = evaluate_documents(extracted_docs, rule_reference=rules)

    processing_warnings: list[str] = []
    failed_docs = [d for d in extracted_docs if d.extraction_status != ExtractionStatus.OK]
    if failed_docs:
        processing_warnings.append(
            f"Incomplete assessment: {len(failed_docs)} of {len(extracted_docs)} file(s) could not be read or processed cleanly."
        )
    for d in extracted_docs:
        for w in d.warnings:
            processing_warnings.append(f"{d.doc_id} ({d.filename}): {w}")

    # Localize findings in selected language (Gemini enrichment for non-English or template fallback)
    localized_items, loc_warnings = await asyncio.to_thread(
        localize_findings,
        findings,
        language,
        False,  # Use fast deterministic reviewed templates by default; Gemini can be enabled if needed
        model_name,
    )
    processing_warnings.extend(loc_warnings)

    run_id = uuid.uuid4().hex[:12]
    logger.info(
        "Preflight completed run_id=%s docs=%d pass=%d fix=%d review=%d lang=%s",
        run_id,
        len(extracted_docs),
        counts.pass_count,
        counts.fix,
        counts.review,
        language.value,
    )

    return PreflightResult(
        run_id=run_id,
        scheme_id=scheme_id,
        scheme_name=str(rules.get("scheme", "")),
        scope=str(rules.get("scope", "")),
        checks=findings,
        counts=counts,
        language=language,
        localized=localized_items,
        documents=extracted_docs,
        disclaimer=get_disclaimer(language),
        model_used=model_name,
        processing_warnings=processing_warnings,
    )


@app.post("/api/localize", response_model=LocalizeResponse)
async def localize_report(payload: LocalizeRequest) -> LocalizeResponse:
    """
    Translate/format fixed findings into the requested language without re-reading documents
    or recomputing/modifying check statuses.
    """
    localized_items, warnings = localize_findings(
        payload.checks,
        payload.language,
        use_gemini=False,
    )
    return LocalizeResponse(
        language=payload.language,
        localized=localized_items,
        disclaimer=get_disclaimer(payload.language),
        warnings=warnings,
    )


@app.post("/api/ask", response_model=AskCheckResponse)
async def ask_assistant(payload: AskCheckRequest) -> AskCheckResponse:
    """
    Answer a citizen's follow-up question about a check or the overall report using
    read-only Gemini function calling (`get_check_explanation`). Never modifies statuses.
    """
    if payload.scheme_id not in SUPPORTED_SCHEME_IDS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported scheme_id '{payload.scheme_id}'.",
        )
    async with _preflight_semaphore:
        return await asyncio.to_thread(answer_check_question, payload)


# Serve built React frontend when present (single-origin Cloud Run deployment)
if STATIC_DIR.is_dir():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (STATIC_DIR / full_path).resolve()
        if full_path and candidate.is_file() and STATIC_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        index_file = STATIC_DIR / "index.html"
        if not index_file.is_file():
            raise HTTPException(status_code=404, detail="Frontend bundle not found.")
        return FileResponse(index_file)
