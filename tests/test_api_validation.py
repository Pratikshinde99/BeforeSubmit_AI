from __future__ import annotations

from fastapi.testclient import TestClient

from backend.main import SUPPORTED_SCHEME_ID, app
from backend.schemas import (
    CheckID,
    CheckStatus,
    Finding,
    LanguageCode,
)

client = TestClient(app)


def test_health_endpoint_hides_secrets():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["scheme_id"] == SUPPORTED_SCHEME_ID
    assert "AQ." not in str(data)
    assert "GEMINI_API_KEY" not in data


def test_preflight_rejects_corrupt_file_signature():
    resp = client.post(
        "/api/preflight",
        data={"scheme_id": SUPPORTED_SCHEME_ID, "language": "en"},
        files=[("files", ("fake.pdf", b"not-a-real-pdf-payload", "application/pdf"))],
    )
    assert resp.status_code == 400
    assert "corrupt" in resp.json()["detail"].lower()


def test_preflight_rejects_unsupported_scheme():
    valid_pdf_stub = b"%PDF-1.4\n" + b"0" * 128 + b"\n%%EOF"
    resp = client.post(
        "/api/preflight",
        data={"scheme_id": "unknown_scheme", "language": "en"},
        files=[("files", ("doc.pdf", valid_pdf_stub, "application/pdf"))],
    )
    assert resp.status_code == 400


def test_preflight_rejects_too_many_files():
    valid_pdf_stub = b"%PDF-1.4\n" + b"0" * 128 + b"\n%%EOF"
    many_files = [("files", (f"doc_{i}.pdf", valid_pdf_stub, "application/pdf")) for i in range(11)]
    resp = client.post(
        "/api/preflight",
        data={"scheme_id": SUPPORTED_SCHEME_ID, "language": "en"},
        files=many_files,
    )
    assert resp.status_code == 400
    assert "10" in resp.json()["detail"]


def test_localize_endpoint_preserves_statuses_and_translates():
    sample_findings = [
        Finding(
            check_id=CheckID.CAP_REQUIRED,
            status=CheckStatus.FIX,
            observed="CAP admission evidence is missing.",
            expected="CAP admission evidence.",
            evidence=[],
            source_url="https://mahadbt.maharashtra.gov.in/",
            rule_version="2026-12-19",
            action_key="fix_cap_required",
        ).model_dump(mode="json")
    ]
    for lang in (LanguageCode.MR.value, LanguageCode.HI.value):
        resp = client.post("/api/localize", json={"checks": sample_findings, "language": lang})
        assert resp.status_code == 200
        body = resp.json()
        assert body["language"] == lang
        assert len(body["localized"]) == 1
        assert body["localized"][0]["check_id"] == "CAP_REQUIRED"


def test_spa_static_serving_and_api_404():
    root_resp = client.get("/")
    assert root_resp.status_code == 200
    assert "BeforeSubmit AI" in root_resp.text

    api_404 = client.get("/api/does-not-exist")
    assert api_404.status_code == 404


def test_samples_endpoints_serve_synthetic_files():
    manifest = client.get("/api/samples/01_issues")
    assert manifest.status_code == 200
    files = manifest.json()["files"]
    assert len(files) == 6
    pdf = client.get("/api/samples/01_issues/income_summary.pdf")
    assert pdf.status_code == 200
    assert pdf.content.startswith(b"%PDF-")


def test_daily_quota_error_returns_honest_review_never_fake_pass(monkeypatch):
    from backend import extraction

    class FakeModels:
        def generate_content(self, **kwargs):
            raise RuntimeError(
                "429 RESOURCE_EXHAUSTED: GenerateRequestsPerDayPerProjectPerModel-FreeTier limit: 20"
            )

    class FakeClient:
        models = FakeModels()

    monkeypatch.setattr(extraction, "_build_client", lambda api_key=None: FakeClient())
    valid_pdf = b"%PDF-1.4\n" + b"0" * 128 + b"\n%%EOF"
    resp = client.post(
        "/api/preflight",
        data={"scheme_id": SUPPORTED_SCHEME_ID, "language": "en"},
        files=[
            ("files", ("a.pdf", valid_pdf, "application/pdf")),
            ("files", ("b.pdf", valid_pdf, "application/pdf")),
        ],
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["counts"]["pass"] == 0
    assert body["counts"]["review"] == 7
    assert any("quota exceeded" in w.lower() for w in body["processing_warnings"])


def test_batch_extraction_maps_doc_ids_cleanly(monkeypatch):
    import json
    from backend import extraction

    payload = {
        "documents": [
            {
                "doc_id": "doc_1",
                "doc_type": "domicile_summary",
                "readable": True,
                "fields": [
                    {
                        "key": "name",
                        "value": "Aarav Rajesh Patil",
                        "page": 1,
                        "evidence_quote": "Applicant name Aarav Rajesh Patil",
                    },
                    {
                        "key": "domicile_state",
                        "value": "Maharashtra",
                        "page": 1,
                        "evidence_quote": "State of domicile Maharashtra",
                    },
                ],
                "warnings": [],
            },
            {
                "doc_id": "doc_2",
                "doc_type": "cap_admission_summary",
                "readable": True,
                "fields": [
                    {
                        "key": "name",
                        "value": "Aarav Rajesh Patil",
                        "page": 1,
                        "evidence_quote": "Applicant name Aarav Rajesh Patil",
                    },
                    {
                        "key": "admission_route",
                        "value": "CAP",
                        "page": 1,
                        "evidence_quote": "Admission route CAP",
                    },
                ],
                "warnings": [],
            },
        ]
    }

    class FakeResp:
        text = json.dumps(payload)

    class FakeModels:
        def generate_content(self, **kwargs):
            return FakeResp()

    class FakeClient:
        models = FakeModels()

    monkeypatch.setattr(extraction, "_build_client", lambda api_key=None: FakeClient())
    docs = extraction.extract_documents_batch(
        [
            ("doc_1", "domicile.png", b"\x89PNG\r\n\x1a\n" + b"0" * 32, "image/png"),
            ("doc_2", "cap.pdf", b"%PDF-1.4\n" + b"0" * 64 + b"\n%%EOF", "application/pdf"),
        ]
    )
    assert len(docs) == 2
    assert docs[0].doc_type.value == "domicile_summary"
    assert docs[1].doc_type.value == "cap_admission_summary"


def test_schemes_catalog_and_dynamic_obc_threshold():
    from backend.validator import evaluate_documents, load_rule_reference_for_scheme
    from tests.test_validator import _base_corrected_docs

    resp = client.get("/api/schemes")
    assert resp.status_code == 200
    schemes = resp.json()["schemes"]
    assert len(schemes) >= 6

    # INR 3,60,000 passes Rajarshi Shahu (8L) but must trigger FIX under OBC Post-Matric (1.5L)
    obc_rules = load_rule_reference_for_scheme("mahadbt_obc_postmatric_2026_27")
    findings, _ = evaluate_documents(_base_corrected_docs(), obc_rules)
    status_by_id = {f.check_id.value: f.status.value for f in findings}
    assert status_by_id["INCOME_LIMIT"] == "FIX"


def test_preflight_endpoint_supports_alternate_mahadbt_scheme_and_returns_matching_id(monkeypatch):
    from backend import main
    from tests.test_validator import _base_corrected_docs

    monkeypatch.setattr(main, "extract_documents_batch", lambda uploads, model_name=None: _base_corrected_docs())
    valid_pdf = b"%PDF-1.4\n" + b"0" * 128 + b"\n%%EOF"
    resp = client.post(
        "/api/preflight",
        data={"scheme_id": "mahadbt_panjabrao_hostel_2026_27", "language": "en"},
        files=[("files", ("doc.pdf", valid_pdf, "application/pdf"))],
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["scheme_id"] == "mahadbt_panjabrao_hostel_2026_27"
    assert "Panjabrao Deshmukh" in body["scheme_name"]


def test_backend_academic_year_rollover_updates_rules_and_localization():
    from datetime import date
    from backend.academic_year import get_current_academic_cycle
    from backend.localization import build_static_localized_items, get_disclaimer
    from backend.validator import evaluate_documents, load_rule_reference_for_scheme
    from tests.test_validator import _base_corrected_docs

    # Dec 2026 -> AY 2026-27 / FY 2025-26
    dec_2026 = get_current_academic_cycle(date(2026, 12, 20))
    assert dec_2026["academic_year"] == "2026-27"
    assert dec_2026["previous_financial_year"] == "2025-26"

    # Jun 2027 -> AY 2027-28 / FY 2026-27
    jun_2027 = get_current_academic_cycle(date(2027, 6, 1))
    assert jun_2027["academic_year"] == "2027-28"
    assert jun_2027["previous_financial_year"] == "2026-27"

    # Verify both primary and catalog schemes roll over automatically in validator
    for sid in ("mahadbt_rcsmy_tech_2026_27", "mahadbt_obc_postmatric_2026_27"):
        rules_2027 = load_rule_reference_for_scheme(sid, reference_date=date(2027, 7, 1))
        assert rules_2027["expected_academic_year"] == "2027-28"
        inc_cfg = next(c for c in rules_2027["checks"] if c["id"] == "INCOME_PERIOD")
        assert inc_cfg["expected_financial_year"] == "2026-27"

        findings, _ = evaluate_documents(_base_corrected_docs(), rules_2027, reference_date=date(2027, 7, 1))
        by_id = {f.check_id.value: f for f in findings}
        # 2025-26 income doc & 2026-27 undertaking become outdated (FIX) once AY rolls to 2027-28
        assert by_id["INCOME_PERIOD"].status.value == "FIX"
        assert "2026-27" in by_id["INCOME_PERIOD"].expected
        assert "2027-28" in by_id["INCOME_PERIOD"].expected
        assert by_id["FAMILY_UNDERTAKING"].status.value == "FIX"
        assert "2027-28" in by_id["FAMILY_UNDERTAKING"].expected

        loc_en = build_static_localized_items(findings, LanguageCode.EN, reference_date=date(2027, 7, 1))
        inc_loc = next(i for i in loc_en if i.check_id == CheckID.INCOME_PERIOD)
        assert "2026-27" in inc_loc.explanation
        assert "2027-28" in inc_loc.action

    assert "2027-28" in get_disclaimer(LanguageCode.EN, reference_date=date(2027, 7, 1))
    assert "2027-28" in get_disclaimer(LanguageCode.MR, reference_date=date(2027, 7, 1))
    assert "2027-28" in get_disclaimer(LanguageCode.HI, reference_date=date(2027, 7, 1))





