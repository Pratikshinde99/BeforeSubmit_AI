from __future__ import annotations

import json
import os
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.main import SUPPORTED_SCHEME_ID, app

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"
ORACLE_PATH = FIXTURES_DIR / "expected_results.json"

client = TestClient(app)


def _upload_scenario(scenario: str, language: str = "en"):
    scenario_dir = FIXTURES_DIR / scenario
    file_paths = sorted(
        p for p in scenario_dir.iterdir()
        if p.is_file() and p.suffix.lower() in {".pdf", ".png", ".jpg", ".jpeg"}
    )
    multipart_files = []
    for p in file_paths:
        mime = "application/pdf" if p.suffix.lower() == ".pdf" else "image/png"
        multipart_files.append(("files", (p.name, p.read_bytes(), mime)))

    start = time.perf_counter()
    resp = client.post(
        "/api/preflight",
        data={"scheme_id": SUPPORTED_SCHEME_ID, "language": language},
        files=multipart_files,
    )
    elapsed = time.perf_counter() - start
    return resp, elapsed


@pytest.mark.skipif(
    not os.getenv("GEMINI_API_KEY", "").strip(),
    reason="GEMINI_API_KEY not configured for live Gemini extraction test.",
)
def test_live_end_to_end_01_issues_and_02_corrected():
    with ORACLE_PATH.open("r", encoding="utf-8") as f:
        oracle = json.load(f)

    # 1. Run 01_issues live through Gemini + deterministic Python rules
    resp1, t1 = _upload_scenario("01_issues", "en")
    assert resp1.status_code == 200, resp1.text
    body1 = resp1.json()
    print(f"\n[01_issues] elapsed={t1:.2f}s model={body1['model_used']} counts={body1['counts']}")

    grouped1 = {"fix": [], "review": [], "pass": []}
    for c in body1["checks"]:
        grouped1[c["status"].lower()].append(c["check_id"])

    assert set(grouped1["fix"]) == set(oracle["01_issues"]["fix"]), body1
    assert set(grouped1["review"]) == set(oracle["01_issues"]["review"]), body1
    assert set(grouped1["pass"]) == set(oracle["01_issues"]["pass"]), body1

    # Verify localization preserves check IDs and statuses across en/mr/hi
    for lang in ("mr", "hi"):
        loc_resp = client.post("/api/localize", json={"checks": body1["checks"], "language": lang})
        assert loc_resp.status_code == 200
        loc_body = loc_resp.json()
        assert [i["check_id"] for i in loc_body["localized"]] == [c["check_id"] for c in body1["checks"]]

    # 2. Run 02_corrected live through Gemini + deterministic Python rules
    resp2, t2 = _upload_scenario("02_corrected", "en")
    assert resp2.status_code == 200, resp2.text
    body2 = resp2.json()
    print(f"[02_corrected] elapsed={t2:.2f}s model={body2['model_used']} counts={body2['counts']}")

    grouped2 = {"fix": [], "review": [], "pass": []}
    for c in body2["checks"]:
        grouped2[c["status"].lower()].append(c["check_id"])

    assert set(grouped2["fix"]) == set(oracle["02_corrected"]["fix"]), body2
    assert set(grouped2["review"]) == set(oracle["02_corrected"]["review"]), body2
    assert set(grouped2["pass"]) == set(oracle["02_corrected"]["pass"]), body2


@pytest.mark.skipif(
    not os.getenv("GEMINI_API_KEY", "").strip(),
    reason="GEMINI_API_KEY not configured for live Gemini extraction test.",
)
def test_live_hard_extended_scenarios():
    ext_oracle_path = FIXTURES_DIR / "expected_results_extended.json"
    with ext_oracle_path.open("r", encoding="utf-8") as f:
        oracle = json.load(f)

    for scenario, expected in oracle.items():
        resp, elapsed = _upload_scenario(scenario, "en")
        assert resp.status_code == 200, f"{scenario}: {resp.text}"
        body = resp.json()
        print(f"\n[{scenario}] elapsed={elapsed:.2f}s model={body['model_used']} counts={body['counts']}")

        grouped = {"fix": [], "review": [], "pass": []}
        for c in body["checks"]:
            grouped[c["status"].lower()].append(c["check_id"])

        assert set(grouped["fix"]) == set(expected["fix"]), f"{scenario} FIX mismatch: {grouped} vs {expected}"
        assert set(grouped["review"]) == set(expected["review"]), f"{scenario} REVIEW mismatch: {grouped} vs {expected}"
        assert set(grouped["pass"]) == set(expected["pass"]), f"{scenario} PASS mismatch: {grouped} vs {expected}"

