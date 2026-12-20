"""Automatic Indian Academic Year (June-May) and preceding Financial Year (April-March) resolver."""
from __future__ import annotations

from datetime import date
from typing import Optional


def get_current_academic_cycle(reference_date: Optional[date] = None) -> dict[str, str]:
    """
    Compute the active Indian Academic Year and preceding Financial Year.

    Matches `frontend/src/utils/academicYear.ts` (academic session begins in June):
      - Dec 2026 -> academic_year="2026-27", previous_financial_year="2025-26"
      - Jun 2027 -> academic_year="2027-28", previous_financial_year="2026-27"
      - Feb 2028 -> academic_year="2027-28", previous_financial_year="2026-27"
    """
    today = reference_date or date.today()
    ay_start = today.year if today.month >= 6 else today.year - 1
    ay_end_short = str((ay_start + 1) % 100).zfill(2)

    fy_start = ay_start - 1
    fy_end_short = str(ay_start % 100).zfill(2)

    academic_year = f"{ay_start}-{ay_end_short}"
    previous_financial_year = f"{fy_start}-{fy_end_short}"

    return {
        "academic_year": academic_year,
        "previous_financial_year": previous_financial_year,
        "ay_label": f"AY {academic_year}",
        "fy_label": f"FY {previous_financial_year}",
    }
