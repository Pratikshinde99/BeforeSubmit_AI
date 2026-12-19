from __future__ import annotations

import json
from pathlib import Path

import pytest

from backend.localization import localize_findings
from backend.schemas import (
    CheckID,
    CheckStatus,
    DocumentType,
    ExtractedDocument,
    ExtractedField,
    ExtractionStatus,
    LanguageCode,
)
from backend.validator import evaluate_documents, load_rule_reference

ORACLE_PATH = Path(__file__).resolve().parent / "fixtures" / "expected_results.json"


def _doc(
    doc_id: str,
    filename: str,
    doc_type: DocumentType,
    fields: dict[str, object],
    status: ExtractionStatus = ExtractionStatus.OK,
) -> ExtractedDocument:
    return ExtractedDocument(
        doc_id=doc_id,
        filename=filename,
        doc_type=doc_type,
        extraction_status=status,
        fields=[
            ExtractedField(key=k, value=v, page=1, evidence_quote=f"{k}: {v}")
            for k, v in fields.items()
        ],
    )


def _base_corrected_docs() -> list[ExtractedDocument]:
    return [
        _doc(
            "doc_1",
            "application_draft.pdf",
            DocumentType.APPLICATION_DRAFT,
            {
                "name": "Aarav Rajesh Patil",
                "academic_year": "2026-27",
                "program": "BE Information Technology",
                "admission_route": "CAP",
                "domicile_state": "Maharashtra",
                "annual_income_inr": "INR 3,60,000",
                "beneficiaries": 1,
            },
        ),
        _doc(
            "doc_2",
            "ssc_marksheet.pdf",
            DocumentType.SSC_MARKSHEET,
            {"name": "Aarav Rajesh Patil", "exam": "SSC / Class 10", "exam_year": "2024", "exam_status": "Pass"},
        ),
        _doc(
            "doc_3",
            "hsc_marksheet.pdf",
            DocumentType.HSC_MARKSHEET,
            {"name": "Aarav Rajesh Patil", "exam": "HSC / Class 12", "exam_year": "2026", "exam_status": "Pass"},
        ),
        _doc(
            "doc_4",
            "domicile_summary.png",
            DocumentType.DOMICILE_SUMMARY,
            {"name": "Aarav Rajesh Patil", "domicile_state": "Maharashtra"},
        ),
        _doc(
            "doc_5",
            "income_summary.pdf",
            DocumentType.INCOME_SUMMARY,
            {"name": "Aarav Rajesh Patil", "financial_year": "2025-26", "annual_income_inr": "INR 3,60,000"},
        ),
        _doc(
            "doc_6",
            "family_undertaking.pdf",
            DocumentType.FAMILY_UNDERTAKING,
            {"name": "Aarav Rajesh Patil", "academic_year": "2026-27", "beneficiaries": 1},
        ),
        _doc(
            "doc_7",
            "cap_admission_summary.pdf",
            DocumentType.CAP_ADMISSION_SUMMARY,
            {"name": "Aarav Rajesh Patil", "academic_year": "2026-27", "admission_route": "CAP", "admission_status": "Admitted"},
        ),
    ]


def _status_map(docs: list[ExtractedDocument]) -> dict[str, str]:
    findings, _ = evaluate_documents(docs, load_rule_reference())
    return {f.check_id.value: f.status.value for f in findings}


def _group_by_status(docs: list[ExtractedDocument]) -> dict[str, list[str]]:
    findings, _ = evaluate_documents(docs, load_rule_reference())
    grouped: dict[str, list[str]] = {"fix": [], "review": [], "pass": []}
    for f in findings:
        grouped[f.status.value.lower()].append(f.check_id.value)
    return grouped


def test_01_issues_fixture_matches_oracle():
    with ORACLE_PATH.open("r", encoding="utf-8") as f:
        oracle = json.load(f)["01_issues"]

    docs = [d for d in _base_corrected_docs() if d.doc_type != DocumentType.CAP_ADMISSION_SUMMARY]
    # Replace HSC name with abbreviated middle name and income FY with 2024-25
    for d in docs:
        if d.doc_type == DocumentType.HSC_MARKSHEET:
            d.fields[0].value = "Aarav R. Patil"
        if d.doc_type == DocumentType.INCOME_SUMMARY:
            d.fields[1].value = "2024-25"

    grouped = _group_by_status(docs)
    assert set(grouped["fix"]) == set(oracle["fix"])
    assert set(grouped["review"]) == set(oracle["review"])
    assert set(grouped["pass"]) == set(oracle["pass"])


def test_02_corrected_fixture_matches_oracle():
    with ORACLE_PATH.open("r", encoding="utf-8") as f:
        oracle = json.load(f)["02_corrected"]

    grouped = _group_by_status(_base_corrected_docs())
    assert set(grouped["fix"]) == set(oracle["fix"])
    assert set(grouped["review"]) == set(oracle["review"])
    assert set(grouped["pass"]) == set(oracle["pass"])


def test_03_missing_ssc_marksheet_is_fix():
    docs = [d for d in _base_corrected_docs() if d.doc_type != DocumentType.SSC_MARKSHEET]
    assert _status_map(docs)["SSC_HSC"] == "FIX"


def test_04_missing_hsc_marksheet_is_fix():
    docs = [d for d in _base_corrected_docs() if d.doc_type != DocumentType.HSC_MARKSHEET]
    assert _status_map(docs)["SSC_HSC"] == "FIX"


def test_05_missing_domicile_even_when_draft_mentions_maharashtra():
    docs = [d for d in _base_corrected_docs() if d.doc_type != DocumentType.DOMICILE_SUMMARY]
    assert _status_map(docs)["DOMICILE"] == "FIX"


def test_06_domicile_other_state_is_fix():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.DOMICILE_SUMMARY:
            d.fields[1].value = "Gujarat"
    assert _status_map(docs)["DOMICILE"] == "FIX"


def test_07_domicile_missing_state_field_is_review():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.DOMICILE_SUMMARY:
            d.fields = [f for f in d.fields if f.key != "domicile_state"]
    assert _status_map(docs)["DOMICILE"] == "REVIEW"


def test_08_missing_income_doc_period_fix_limit_review():
    docs = [d for d in _base_corrected_docs() if d.doc_type != DocumentType.INCOME_SUMMARY]
    statuses = _status_map(docs)
    assert statuses["INCOME_PERIOD"] == "FIX"
    assert statuses["INCOME_LIMIT"] == "REVIEW"


def test_09_income_period_error_independent_of_limit_pass():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.INCOME_SUMMARY:
            d.fields[1].value = "2024-25"
            d.fields[2].value = "INR 3,60,000"
    statuses = _status_map(docs)
    assert statuses["INCOME_PERIOD"] == "FIX"
    assert statuses["INCOME_LIMIT"] == "PASS"


@pytest.mark.parametrize("fy_text", ["2025-26", "FY 2025-2026", "2025/26", "2025–26"])
def test_10_financial_year_formats_pass(fy_text: str):
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.INCOME_SUMMARY:
            d.fields[1].value = fy_text
    assert _status_map(docs)["INCOME_PERIOD"] == "PASS"


def test_11_income_at_exact_threshold_800000_passes():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.INCOME_SUMMARY:
            d.fields[2].value = "INR 8,00,000"
    assert _status_map(docs)["INCOME_LIMIT"] == "PASS"


def test_12_income_above_threshold_800001_is_fix():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.INCOME_SUMMARY:
            d.fields[2].value = "INR 8,00,001"
    assert _status_map(docs)["INCOME_LIMIT"] == "FIX"


def test_13_income_unparseable_is_review():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.INCOME_SUMMARY:
            d.fields[2].value = "approx eight lakhs"
    assert _status_map(docs)["INCOME_LIMIT"] == "REVIEW"


def test_14_beneficiaries_two_passes():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.FAMILY_UNDERTAKING:
            d.fields[2].value = 2
    assert _status_map(docs)["FAMILY_UNDERTAKING"] == "PASS"


def test_15_beneficiaries_three_is_fix():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.FAMILY_UNDERTAKING:
            d.fields[2].value = 3
    assert _status_map(docs)["FAMILY_UNDERTAKING"] == "FIX"


def test_16_undertaking_wrong_year_is_fix():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.FAMILY_UNDERTAKING:
            d.fields[1].value = "2025-26"
    assert _status_map(docs)["FAMILY_UNDERTAKING"] == "FIX"


def test_17_cap_draft_alone_not_sufficient():
    docs = [d for d in _base_corrected_docs() if d.doc_type != DocumentType.CAP_ADMISSION_SUMMARY]
    assert _status_map(docs)["CAP_REQUIRED"] == "FIX"


def test_18_cap_non_cap_route_is_fix():
    docs = _base_corrected_docs()
    for d in docs:
        if d.doc_type == DocumentType.CAP_ADMISSION_SUMMARY:
            d.fields[2].value = "Institute Level"
    assert _status_map(docs)["CAP_REQUIRED"] == "FIX"


def test_19_unreadable_upload_prevents_false_pass_or_false_missing():
    docs = [
        _doc("doc_1", "bad_scan.png", DocumentType.UNKNOWN, {}, status=ExtractionStatus.UNREADABLE),
    ]
    statuses = _status_map(docs)
    assert all(s == "REVIEW" for s in statuses.values())


def test_20_duplicate_conflicting_income_records_is_review():
    docs = _base_corrected_docs()
    docs.append(
        _doc(
            "doc_8",
            "income_alt.pdf",
            DocumentType.INCOME_SUMMARY,
            {"name": "Aarav Rajesh Patil", "financial_year": "2024-25", "annual_income_inr": "INR 9,00,000"},
        )
    )
    statuses = _status_map(docs)
    assert statuses["INCOME_PERIOD"] == "REVIEW"
    assert statuses["INCOME_LIMIT"] == "REVIEW"


def test_21_name_mixed_case_and_whitespace_passes():
    docs = _base_corrected_docs()
    docs[1].fields[0].value = "  aarav   RAJESH  patil "
    assert _status_map(docs)["NAME_VARIATION"] == "PASS"


def test_22_clearly_different_name_is_review_without_fraud_word():
    docs = _base_corrected_docs()
    docs[2].fields[0].value = "Rohan Suresh Kulkarni"
    findings, _ = evaluate_documents(docs, load_rule_reference())
    name_finding = next(f for f in findings if f.check_id == CheckID.NAME_VARIATION)
    assert name_finding.status == CheckStatus.REVIEW
    assert "fraud" not in name_finding.observed.lower()
    assert "automatic rejection" not in name_finding.observed.lower()


def test_23_localization_consistency_across_en_mr_hi():
    findings, _ = evaluate_documents(_base_corrected_docs(), load_rule_reference())
    for lang in (LanguageCode.EN, LanguageCode.MR, LanguageCode.HI):
        localized, warnings = localize_findings(findings, lang, use_gemini=False)
        assert warnings == []
        assert [item.check_id for item in localized] == [f.check_id for f in findings]
        assert all(item.title and item.explanation and item.action for item in localized)
