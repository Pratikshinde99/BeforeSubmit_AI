"""Centralized runtime configuration for BeforeSubmit AI (no secrets hard-coded)."""
from __future__ import annotations

import os
from dotenv import load_dotenv

load_dotenv()

SUPPORTED_SCHEME_ID: str = "mahadbt_rcsmy_tech_2026_27"
SUPPORTED_SCHEME_IDS: tuple[str, ...] = (
    "mahadbt_rcsmy_tech_2026_27",
    "mahadbt_panjabrao_hostel_2026_27",
    "mahadbt_obc_postmatric_2026_27",
    "mahadbt_obc_freeship_2026_27",
    "mahadbt_sc_postmatric_2026_27",
    "mahadbt_minority_tech_2026_27",
)
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-4-hydrogen").strip() or "gemini-4-hydrogen"
PORT: int = int(os.getenv("PORT", "8080"))
MAX_FILES: int = int(os.getenv("MAX_FILES", "10"))
MAX_FILE_SIZE_MB: int = int(os.getenv("MAX_FILE_SIZE_MB", "5"))
MAX_TOTAL_SIZE_MB: int = int(os.getenv("MAX_TOTAL_SIZE_MB", "20"))
REQUEST_TIMEOUT_SECONDS: int = int(os.getenv("REQUEST_TIMEOUT_SECONDS", "45"))
MAX_CONCURRENT_PREFLIGHTS: int = int(os.getenv("MAX_CONCURRENT_PREFLIGHTS", "4"))

MAX_FILE_SIZE_BYTES: int = MAX_FILE_SIZE_MB * 1024 * 1024
MAX_TOTAL_SIZE_BYTES: int = MAX_TOTAL_SIZE_MB * 1024 * 1024

ALLOWED_SAMPLE_SCENARIOS: tuple[str, ...] = (
    "01_issues",
    "02_corrected",
    "03_hard_multiple_fixes",
    "04_hard_boundary_pass",
    "05_hard_injection_and_conflicts",
    "06_hard_unreadable_scan",
)


def get_gemini_api_key() -> str:
    """Return the server-side Gemini API key from environment without logging it."""
    return os.getenv("GEMINI_API_KEY", "").strip()
