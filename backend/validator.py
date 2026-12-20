from __future__ import annotations

import json
import re
from datetime import date
from pathlib import Path
from typing import Any, Optional

from backend.academic_year import get_current_academic_cycle
from backend.schemas import (
    CheckID,
    CheckStatus,
    DocumentType,
    EvidenceRef,
    ExtractedDocument,
    ExtractedField,
    ExtractionStatus,
    Finding,
    StatusCounts,
)

RULES_PATH = Path(__file__).resolve().parent / "rules" / "demo_rule_reference.json"
CATALOG_PATH = Path(__file__).resolve().parent / "rules" / "schemes_catalog.json"


def load_rule_reference(path: Path = RULES_PATH) -> dict[str, Any]:
    """Load the versioned, reviewed rule reference JSON."""
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_schemes_catalog(
    path: Path = CATALOG_PATH,
    reference_date: Optional[date] = None,
) -> list[dict[str, Any]]:
    """Load the multi-scheme MahaDBT catalog with dynamically resolved academic/financial years."""
    cycle = get_current_academic_cycle(reference_date)
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)

    resolved: list[dict[str, Any]] = []
    for raw_entry in data.get("schemes", []):
        entry = dict(raw_entry)
        raw_scope = str(entry.get("scope", ""))
        entry["scope"] = raw_scope.replace("{ay_label}", cycle["ay_label"])
        fy_setting = str(entry.get("expected_financial_year", "auto")).strip().lower()
        if not fy_setting or fy_setting == "auto":
            entry["expected_financial_year"] = cycle["previous_financial_year"]
        entry["expected_academic_year"] = cycle["academic_year"]
        resolved.append(entry)
    return resolved


def load_rule_reference_for_scheme(
    scheme_id: str,
    reference_date: Optional[date] = None,
) -> dict[str, Any]:
    """Build a validator-compatible rule_reference dict for any supported MahaDBT scheme."""
    cycle = get_current_academic_cycle(reference_date)
    base = load_rule_reference()

    if scheme_id == "mahadbt_rcsmy_tech_2026_27":
        updated_checks: list[dict[str, Any]] = []
        for chk in base.get("checks", []):
            item = dict(chk)
            if item.get("id") == "INCOME_PERIOD":
                item["expected_financial_year"] = cycle["previous_financial_year"]
            updated_checks.append(item)
        return {
            **base,
            "scope": re.sub(r"20\d{2}-\d{2}", cycle["academic_year"], str(base.get("scope", ""))),
            "expected_academic_year": cycle["academic_year"],
            "checks": updated_checks,
        }

    for entry in load_schemes_catalog(reference_date=reference_date):
        if entry.get("scheme_id") == scheme_id:
            return {
                "scheme": entry["scheme"],
                "source": entry["source"],
                "source_checked": entry.get("source_checked", "2026-12-19"),
                "scope": entry["scope"],
                "expected_academic_year": entry["expected_academic_year"],
                "checks": [
                    {"id": "SSC_HSC", "type": "required_docs", "required": ["ssc_marksheet", "hsc_marksheet"]},
                    {"id": "DOMICILE", "type": "required_doc_and_state", "state": entry.get("state", "Maharashtra")},
                    {
                        "id": "INCOME_PERIOD",
                        "type": "required_doc_and_period",
                        "expected_financial_year": entry["expected_financial_year"],
                    },
                    {"id": "INCOME_LIMIT", "type": "numeric", "max_inr": int(entry.get("max_inr", 800000))},
                    {
                        "id": "FAMILY_UNDERTAKING",
                        "type": "required_doc_and_count",
                        "max_beneficiaries": int(entry.get("max_beneficiaries", 2)),
                    },
                    {"id": "CAP_REQUIRED", "type": "required_doc"},
                    {"id": "NAME_VARIATION", "type": "cross_document_review"},
                ],
            }
    return load_rule_reference_for_scheme("mahadbt_rcsmy_tech_2026_27", reference_date=reference_date)


def _normalize_whitespace_case(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip()).lower()


def normalize_financial_year(raw: Any) -> Optional[str]:
    """Normalize financial/academic year strings like '2025-26', '2025-2026', 'FY 2025/26' -> '2025-26'."""
    if raw is None:
        return None
    text = str(raw).strip()
    if not text:
        return None
    # Match YYYY-YY or YYYY-YYYY with -, /, or en/em-dash
    match = re.search(r"\b(20\d{2})\s*[-/–—]\s*(?:(20\d{2})|(\d{2}))\b", text)
    if not match:
        return None
    start_year = int(match.group(1))
    end_full = match.group(2)
    end_short = match.group(3)
    if end_full is not None:
        end_year_int = int(end_full)
        if end_year_int != start_year + 1:
            return None
        return f"{start_year}-{str(end_year_int)[-2:]}"
    if end_short is not None:
        expected_short = (start_year + 1) % 100
        if int(end_short) != expected_short:
            return None
        return f"{start_year}-{end_short}"
    return None


def parse_inr_amount(raw: Any) -> Optional[float]:
    """Parse INR numeric values like 'INR 3,60,000', '₹8,00,000', 360000."""
    if raw is None or isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        return float(raw) if raw >= 0 else None
    text = str(raw).strip()
    if not text:
        return None
    cleaned = re.sub(r"(?i)\b(?:inr|rs\.?)\b|₹", "", text).strip()
    cleaned = cleaned.replace(",", "").replace(" ", "")
    if not re.fullmatch(r"\d+(?:\.\d+)?", cleaned):
        return None
    return float(cleaned)


def parse_beneficiary_count(raw: Any) -> Optional[int]:
    """Parse integer beneficiary count."""
    if raw is None or isinstance(raw, bool):
        return None
    if isinstance(raw, int):
        return raw if raw >= 0 else None
    if isinstance(raw, float):
        return int(raw) if raw >= 0 and raw.is_integer() else None
    text = _normalize_whitespace_case(str(raw))
    word_map = {"zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5}
    if text in word_map:
        return word_map[text]
    if re.fullmatch(r"\d+", text):
        return int(text)
    return None


def _get_field(doc: ExtractedDocument, key: str) -> Optional[ExtractedField]:
    for field in doc.fields:
        if field.key == key and field.value is not None and str(field.value).strip() != "":
            return field
    return None


def _make_evidence(doc: ExtractedDocument, field: Optional[ExtractedField] = None, fallback_quote: Optional[str] = None) -> EvidenceRef:
    if field is not None:
        quote = (field.evidence_quote or f"{field.key}: {field.value}").strip()
        return EvidenceRef(
            doc_id=doc.doc_id,
            filename=doc.filename,
            page=field.page or 1,
            quote=quote[:240],
        )
    return EvidenceRef(
        doc_id=doc.doc_id,
        filename=doc.filename,
        page=1,
        quote=(fallback_quote or f"Document type: {doc.doc_type.value}")[:240],
    )


def _has_unreadable_uploads(documents: list[ExtractedDocument]) -> bool:
    return any(
        d.extraction_status != ExtractionStatus.OK or d.doc_type == DocumentType.UNKNOWN
        for d in documents
    )


def _docs_by_type(documents: list[ExtractedDocument], doc_type: DocumentType) -> list[ExtractedDocument]:
    return [d for d in documents if d.doc_type == doc_type]


def _evaluate_ssc_hsc(
    documents: list[ExtractedDocument],
    has_unreadable: bool,
    source_url: str,
    rule_version: str,
) -> Finding:
    ssc_docs = _docs_by_type(documents, DocumentType.SSC_MARKSHEET)
    hsc_docs = _docs_by_type(documents, DocumentType.HSC_MARKSHEET)

    ok_ssc = [d for d in ssc_docs if d.extraction_status == ExtractionStatus.OK]
    ok_hsc = [d for d in hsc_docs if d.extraction_status == ExtractionStatus.OK]

    evidence: list[EvidenceRef] = []
    for d in ok_ssc + ok_hsc:
        exam_f = _get_field(d, "exam") or _get_field(d, "name")
        evidence.append(_make_evidence(d, exam_f, f"{d.doc_type.value} ({d.filename})"))

    missing = []
    if not ssc_docs:
        missing.append("SSC marksheet")
    if not hsc_docs:
        missing.append("HSC marksheet")

    if len(ok_ssc) > 1 or len(ok_hsc) > 1:
        return Finding(
            check_id=CheckID.SSC_HSC,
            status=CheckStatus.REVIEW,
            observed="Multiple SSC or HSC marksheets uploaded; verify which record applies.",
            expected="One readable SSC marksheet and one readable HSC marksheet.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_ssc_hsc",
        )

    if any(d.extraction_status != ExtractionStatus.OK for d in ssc_docs + hsc_docs):
        return Finding(
            check_id=CheckID.SSC_HSC,
            status=CheckStatus.REVIEW,
            observed="SSC/HSC marksheet upload could not be read reliably.",
            expected="Readable SSC and HSC marksheets.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_ssc_hsc",
        )

    if missing:
        if has_unreadable:
            return Finding(
                check_id=CheckID.SSC_HSC,
                status=CheckStatus.REVIEW,
                observed=f"Could not confirm {', '.join(missing)} because one or more uploaded files could not be classified or read.",
                expected="Readable SSC and HSC marksheets.",
                evidence=evidence,
                source_url=source_url,
                rule_version=rule_version,
                action_key="review_ssc_hsc",
            )
        return Finding(
            check_id=CheckID.SSC_HSC,
            status=CheckStatus.FIX,
            observed=f"Missing required document(s): {', '.join(missing)}.",
            expected="Both SSC (Class 10) and HSC (Class 12) marksheets for first-year BE.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="fix_ssc_hsc",
        )

    return Finding(
        check_id=CheckID.SSC_HSC,
        status=CheckStatus.PASS,
        observed="Both SSC and HSC marksheets are present and readable.",
        expected="SSC and HSC marksheets present.",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="pass_ssc_hsc",
    )


def _evaluate_domicile(
    documents: list[ExtractedDocument],
    has_unreadable: bool,
    expected_state: str,
    source_url: str,
    rule_version: str,
) -> Finding:
    dom_docs = _docs_by_type(documents, DocumentType.DOMICILE_SUMMARY)
    if not dom_docs:
        status = CheckStatus.REVIEW if has_unreadable else CheckStatus.FIX
        return Finding(
            check_id=CheckID.DOMICILE,
            status=status,
            observed="Domicile evidence was not found in readable supporting uploads." if has_unreadable else "Domicile evidence document is missing.",
            expected=f"Domicile evidence specifying {expected_state}.",
            evidence=[],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_domicile" if status == CheckStatus.REVIEW else "fix_domicile",
        )

    if len(dom_docs) > 1 or any(d.extraction_status != ExtractionStatus.OK for d in dom_docs):
        evidence = [_make_evidence(d, _get_field(d, "domicile_state")) for d in dom_docs]
        return Finding(
            check_id=CheckID.DOMICILE,
            status=CheckStatus.REVIEW,
            observed="Multiple or unreadable domicile records found.",
            expected=f"Single readable domicile record specifying {expected_state}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_domicile",
        )

    doc = dom_docs[0]
    state_field = _get_field(doc, "domicile_state")
    if state_field is None:
        return Finding(
            check_id=CheckID.DOMICILE,
            status=CheckStatus.REVIEW,
            observed="Domicile document found, but state of domicile is unclear or missing.",
            expected=f"Domicile state: {expected_state}.",
            evidence=[_make_evidence(doc)],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_domicile",
        )

    observed_state = str(state_field.value).strip()
    norm_observed = _normalize_whitespace_case(observed_state)
    norm_expected = _normalize_whitespace_case(expected_state)
    evidence = [_make_evidence(doc, state_field)]

    if norm_observed == norm_expected or norm_expected in norm_observed:
        return Finding(
            check_id=CheckID.DOMICILE,
            status=CheckStatus.PASS,
            observed=f"Domicile state verified as {observed_state}.",
            expected=f"Domicile state: {expected_state}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="pass_domicile",
        )

    return Finding(
        check_id=CheckID.DOMICILE,
        status=CheckStatus.FIX,
        observed=f"Domicile state is '{observed_state}', which does not match {expected_state}.",
        expected=f"Domicile state: {expected_state}.",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="fix_domicile",
    )


def _evaluate_income_period(
    documents: list[ExtractedDocument],
    has_unreadable: bool,
    expected_fy: str,
    expected_ay: str,
    source_url: str,
    rule_version: str,
) -> Finding:
    inc_docs = _docs_by_type(documents, DocumentType.INCOME_SUMMARY)
    if not inc_docs:
        status = CheckStatus.REVIEW if has_unreadable else CheckStatus.FIX
        return Finding(
            check_id=CheckID.INCOME_PERIOD,
            status=status,
            observed="Income evidence could not be confirmed from unreadable uploads." if has_unreadable else "Family income evidence document is missing.",
            expected=f"Family income certificate covering financial year {expected_fy} (for AY {expected_ay}).",
            evidence=[],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_period" if status == CheckStatus.REVIEW else "fix_income_period",
        )

    if len(inc_docs) > 1 or any(d.extraction_status != ExtractionStatus.OK for d in inc_docs):
        evidence = [_make_evidence(d, _get_field(d, "financial_year")) for d in inc_docs]
        return Finding(
            check_id=CheckID.INCOME_PERIOD,
            status=CheckStatus.REVIEW,
            observed="Multiple or unreadable income evidence files uploaded.",
            expected=f"Single readable income record for financial year {expected_fy}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_period",
        )

    doc = inc_docs[0]
    fy_field = _get_field(doc, "financial_year")
    if fy_field is None:
        return Finding(
            check_id=CheckID.INCOME_PERIOD,
            status=CheckStatus.REVIEW,
            observed="Income evidence found, but financial year is missing or unclear.",
            expected=f"Financial year {expected_fy}.",
            evidence=[_make_evidence(doc)],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_period",
        )

    normalized_fy = normalize_financial_year(fy_field.value)
    evidence = [_make_evidence(doc, fy_field)]
    if normalized_fy is None:
        return Finding(
            check_id=CheckID.INCOME_PERIOD,
            status=CheckStatus.REVIEW,
            observed=f"Financial year '{fy_field.value}' could not be unambiguously parsed.",
            expected=f"Financial year {expected_fy}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_period",
        )

    if normalized_fy == expected_fy:
        return Finding(
            check_id=CheckID.INCOME_PERIOD,
            status=CheckStatus.PASS,
            observed=f"Income evidence covers financial year {normalized_fy}.",
            expected=f"Financial year {expected_fy}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="pass_income_period",
        )

    return Finding(
        check_id=CheckID.INCOME_PERIOD,
        status=CheckStatus.FIX,
        observed=f"Income evidence is for financial year {normalized_fy} instead of {expected_fy}.",
        expected=f"Financial year {expected_fy} (for AY {expected_ay}).",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="fix_income_period",
    )


def _evaluate_income_limit(
    documents: list[ExtractedDocument],
    max_inr: int,
    source_url: str,
    rule_version: str,
) -> Finding:
    inc_docs = _docs_by_type(documents, DocumentType.INCOME_SUMMARY)
    if not inc_docs:
        return Finding(
            check_id=CheckID.INCOME_LIMIT,
            status=CheckStatus.REVIEW,
            observed="Annual family income could not be verified because income evidence is missing or unreadable.",
            expected=f"Annual family income at most INR {max_inr:,}.",
            evidence=[],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_limit",
        )

    if len(inc_docs) > 1 or any(d.extraction_status != ExtractionStatus.OK for d in inc_docs):
        evidence = [_make_evidence(d, _get_field(d, "annual_income_inr")) for d in inc_docs]
        return Finding(
            check_id=CheckID.INCOME_LIMIT,
            status=CheckStatus.REVIEW,
            observed="Multiple or unreadable income evidence files; cannot verify income amount.",
            expected=f"Annual family income at most INR {max_inr:,}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_limit",
        )

    doc = inc_docs[0]
    inc_field = _get_field(doc, "annual_income_inr")
    if inc_field is None:
        return Finding(
            check_id=CheckID.INCOME_LIMIT,
            status=CheckStatus.REVIEW,
            observed="Income evidence found, but annual income amount is missing or unclear.",
            expected=f"Annual family income at most INR {max_inr:,}.",
            evidence=[_make_evidence(doc)],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_limit",
        )

    amount = parse_inr_amount(inc_field.value)
    evidence = [_make_evidence(doc, inc_field)]
    if amount is None:
        return Finding(
            check_id=CheckID.INCOME_LIMIT,
            status=CheckStatus.REVIEW,
            observed=f"Annual family income value '{inc_field.value}' could not be parsed cleanly.",
            expected=f"Annual family income at most INR {max_inr:,}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_income_limit",
        )

    formatted_amt = f"INR {int(amount):,}" if amount.is_integer() else f"INR {amount:,.2f}"
    if amount <= max_inr:
        return Finding(
            check_id=CheckID.INCOME_LIMIT,
            status=CheckStatus.PASS,
            observed=f"Annual family income is {formatted_amt} (within INR {max_inr:,} limit).",
            expected=f"Annual family income <= INR {max_inr:,}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="pass_income_limit",
        )

    return Finding(
        check_id=CheckID.INCOME_LIMIT,
        status=CheckStatus.FIX,
        observed=f"Annual family income is {formatted_amt}, which exceeds INR {max_inr:,}.",
        expected=f"Annual family income <= INR {max_inr:,}.",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="fix_income_limit",
    )


def _evaluate_family_undertaking(
    documents: list[ExtractedDocument],
    has_unreadable: bool,
    max_beneficiaries: int,
    expected_ay: str,
    source_url: str,
    rule_version: str,
) -> Finding:
    und_docs = _docs_by_type(documents, DocumentType.FAMILY_UNDERTAKING)
    if not und_docs:
        status = CheckStatus.REVIEW if has_unreadable else CheckStatus.FIX
        return Finding(
            check_id=CheckID.FAMILY_UNDERTAKING,
            status=status,
            observed="Family undertaking could not be confirmed from unreadable uploads." if has_unreadable else "Family undertaking declaration is missing.",
            expected=f"Current-year ({expected_ay}) declaration that family beneficiaries <= {max_beneficiaries}.",
            evidence=[],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_family_undertaking" if status == CheckStatus.REVIEW else "fix_family_undertaking",
        )

    if len(und_docs) > 1 or any(d.extraction_status != ExtractionStatus.OK for d in und_docs):
        evidence = [_make_evidence(d, _get_field(d, "beneficiaries")) for d in und_docs]
        return Finding(
            check_id=CheckID.FAMILY_UNDERTAKING,
            status=CheckStatus.REVIEW,
            observed="Multiple or unreadable family undertaking records found.",
            expected=f"Single readable declaration for {expected_ay} with <= {max_beneficiaries} beneficiaries.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_family_undertaking",
        )

    doc = und_docs[0]
    ben_field = _get_field(doc, "beneficiaries")
    ay_field = _get_field(doc, "academic_year")
    evidence = [
        _make_evidence(doc, f)
        for f in (ben_field, ay_field)
        if f is not None
    ] or [_make_evidence(doc)]

    count = parse_beneficiary_count(ben_field.value) if ben_field else None
    norm_ay = normalize_financial_year(ay_field.value) if ay_field else None

    if count is not None and count > max_beneficiaries:
        return Finding(
            check_id=CheckID.FAMILY_UNDERTAKING,
            status=CheckStatus.FIX,
            observed=f"Declared {count} family beneficiaries, which exceeds the limit of {max_beneficiaries}.",
            expected=f"At most {max_beneficiaries} family beneficiaries for {expected_ay}.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="fix_family_undertaking",
        )

    if ay_field is not None and norm_ay is not None and norm_ay != expected_ay:
        return Finding(
            check_id=CheckID.FAMILY_UNDERTAKING,
            status=CheckStatus.FIX,
            observed=f"Family undertaking is for academic year {norm_ay} instead of current year {expected_ay}.",
            expected=f"Current-year ({expected_ay}) declaration with <= {max_beneficiaries} beneficiaries.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="fix_family_undertaking",
        )

    if count is None or ay_field is None or norm_ay is None:
        return Finding(
            check_id=CheckID.FAMILY_UNDERTAKING,
            status=CheckStatus.REVIEW,
            observed="Family undertaking found, but beneficiary count or academic year is missing or ambiguous.",
            expected=f"Current-year ({expected_ay}) declaration with <= {max_beneficiaries} beneficiaries.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_family_undertaking",
        )

    return Finding(
        check_id=CheckID.FAMILY_UNDERTAKING,
        status=CheckStatus.PASS,
        observed=f"Current-year ({norm_ay}) undertaking declares {count} family beneficiary(ies) (limit {max_beneficiaries}).",
        expected=f"Current-year ({expected_ay}) declaration with <= {max_beneficiaries} beneficiaries.",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="pass_family_undertaking",
    )


def _evaluate_cap_required(
    documents: list[ExtractedDocument],
    has_unreadable: bool,
    source_url: str,
    rule_version: str,
) -> Finding:
    cap_docs = _docs_by_type(documents, DocumentType.CAP_ADMISSION_SUMMARY)
    if not cap_docs:
        status = CheckStatus.REVIEW if has_unreadable else CheckStatus.FIX
        return Finding(
            check_id=CheckID.CAP_REQUIRED,
            status=status,
            observed="CAP admission evidence could not be confirmed from unreadable uploads." if has_unreadable else "CAP admission evidence is missing (a draft declaration alone is insufficient).",
            expected="Supporting CAP admission document for fresh Technical Education application.",
            evidence=[],
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_cap_required" if status == CheckStatus.REVIEW else "fix_cap_required",
        )

    if len(cap_docs) > 1 or any(d.extraction_status != ExtractionStatus.OK for d in cap_docs):
        evidence = [_make_evidence(d, _get_field(d, "admission_route")) for d in cap_docs]
        return Finding(
            check_id=CheckID.CAP_REQUIRED,
            status=CheckStatus.REVIEW,
            observed="Multiple or unreadable CAP admission records found.",
            expected="Single readable CAP admission evidence document.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_cap_required",
        )

    doc = cap_docs[0]
    route_field = _get_field(doc, "admission_route")
    status_field = _get_field(doc, "admission_status")
    evidence = [
        _make_evidence(doc, f)
        for f in (route_field, status_field)
        if f is not None
    ] or [_make_evidence(doc)]

    if route_field is None:
        return Finding(
            check_id=CheckID.CAP_REQUIRED,
            status=CheckStatus.REVIEW,
            observed="Admission document uploaded, but CAP admission route is not explicitly stated.",
            expected="CAP admission evidence confirming Centralized Admission Process route.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_cap_required",
        )

    norm_route = _normalize_whitespace_case(str(route_field.value))
    if "cap" in norm_route or "centralized admission" in norm_route:
        return Finding(
            check_id=CheckID.CAP_REQUIRED,
            status=CheckStatus.PASS,
            observed=f"CAP admission evidence verified (route: {route_field.value}).",
            expected="CAP admission evidence present.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="pass_cap_required",
        )

    return Finding(
        check_id=CheckID.CAP_REQUIRED,
        status=CheckStatus.FIX,
        observed=f"Admission route '{route_field.value}' is not CAP.",
        expected="CAP admission evidence for fresh Technical Education application.",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="fix_cap_required",
    )


def _evaluate_name_variation(
    documents: list[ExtractedDocument],
    has_unreadable: bool,
    source_url: str,
    rule_version: str,
) -> Finding:
    readable_docs = [d for d in documents if d.extraction_status == ExtractionStatus.OK]
    name_entries: list[tuple[ExtractedDocument, ExtractedField, str]] = []

    for doc in readable_docs:
        nf = _get_field(doc, "name")
        if nf is not None:
            norm = _normalize_whitespace_case(str(nf.value))
            if norm:
                name_entries.append((doc, nf, norm))

    evidence = [_make_evidence(doc, nf) for doc, nf, _ in name_entries]

    if len(name_entries) < 2:
        return Finding(
            check_id=CheckID.NAME_VARIATION,
            status=CheckStatus.REVIEW,
            observed="Fewer than two readable documents contain an applicant name for cross-document comparison.",
            expected="Consistent applicant name across uploaded documents.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="review_name_variation",
        )

    unique_norms = {norm for _, _, norm in name_entries}
    if len(unique_norms) == 1:
        if has_unreadable:
            return Finding(
                check_id=CheckID.NAME_VARIATION,
                status=CheckStatus.REVIEW,
                observed="Names match across readable documents, but one or more uploads could not be read.",
                expected="Consistent applicant name across all uploaded documents.",
                evidence=evidence,
                source_url=source_url,
                rule_version=rule_version,
                action_key="review_name_variation",
            )
        canonical = str(name_entries[0][1].value).strip()
        return Finding(
            check_id=CheckID.NAME_VARIATION,
            status=CheckStatus.PASS,
            observed=f"Applicant name '{canonical}' is consistent across {len(name_entries)} documents.",
            expected="Consistent applicant name across uploaded documents.",
            evidence=evidence,
            source_url=source_url,
            rule_version=rule_version,
            action_key="pass_name_variation",
        )

    # Collect distinct display forms with doc labels
    variants: list[str] = []
    seen_display: set[str] = set()
    for doc, nf, _ in name_entries:
        display = str(nf.value).strip()
        if display not in seen_display:
            seen_display.add(display)
            variants.append(f"'{display}' ({doc.filename})")

    return Finding(
        check_id=CheckID.NAME_VARIATION,
        status=CheckStatus.REVIEW,
        observed=f"Name variation detected across documents: {' vs '.join(variants)}. Confirm whether this refers to the same applicant.",
        expected="Consistent applicant name across all supporting documents (abbreviations require manual confirmation, not automatic rejection).",
        evidence=evidence,
        source_url=source_url,
        rule_version=rule_version,
        action_key="review_name_variation",
    )


def evaluate_documents(
    documents: list[ExtractedDocument],
    rule_reference: Optional[dict[str, Any]] = None,
    reference_date: Optional[date] = None,
) -> tuple[list[Finding], StatusCounts]:
    """Run all 7 deterministic MahaDBT preflight checks against extracted documents."""
    cycle = get_current_academic_cycle(reference_date)
    rules = rule_reference or load_rule_reference_for_scheme(
        "mahadbt_rcsmy_tech_2026_27", reference_date=reference_date
    )
    source_url = str(rules.get("source", ""))
    rule_version = str(rules.get("source_checked", "2026-12-19"))

    checks_cfg = {c["id"]: c for c in rules.get("checks", [])}
    domicile_state = str(checks_cfg.get("DOMICILE", {}).get("state", "Maharashtra"))
    raw_fy = str(checks_cfg.get("INCOME_PERIOD", {}).get("expected_financial_year", "auto")).strip()
    expected_fy = cycle["previous_financial_year"] if (not raw_fy or raw_fy.lower() == "auto") else raw_fy
    max_inr = int(checks_cfg.get("INCOME_LIMIT", {}).get("max_inr", 800000))
    max_beneficiaries = int(checks_cfg.get("FAMILY_UNDERTAKING", {}).get("max_beneficiaries", 2))
    raw_ay = str(rules.get("expected_academic_year", "")).strip()
    expected_ay = raw_ay if raw_ay else cycle["academic_year"]

    has_unreadable = _has_unreadable_uploads(documents)

    findings = [
        _evaluate_ssc_hsc(documents, has_unreadable, source_url, rule_version),
        _evaluate_domicile(documents, has_unreadable, domicile_state, source_url, rule_version),
        _evaluate_income_period(documents, has_unreadable, expected_fy, expected_ay, source_url, rule_version),
        _evaluate_income_limit(documents, max_inr, source_url, rule_version),
        _evaluate_family_undertaking(documents, has_unreadable, max_beneficiaries, expected_ay, source_url, rule_version),
        _evaluate_cap_required(documents, has_unreadable, source_url, rule_version),
        _evaluate_name_variation(documents, has_unreadable, source_url, rule_version),
    ]

    counts = StatusCounts(
        **{
            "pass": sum(1 for f in findings if f.status == CheckStatus.PASS),
            "fix": sum(1 for f in findings if f.status == CheckStatus.FIX),
            "review": sum(1 for f in findings if f.status == CheckStatus.REVIEW),
            "total": len(findings),
        }
    )
    return findings, counts
