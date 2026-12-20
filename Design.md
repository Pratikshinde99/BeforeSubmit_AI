# BeforeSubmit AI — Design Document

## 1. Purpose & Scope
BeforeSubmit AI is a citizen-first scholarship preflight tool built for **Gemini 4 Sprints Pune**. It helps applicants catch fixable paperwork mistakes before submitting a MahaDBT application:
- **Configured schemes (6):** *Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh Shishyavrutti Yojna (EBC)*, *Dr. Panjabrao Deshmukh Hostel Allowance*, *OBC Post-Matric Scholarship*, *OBC Freeship*, *GOI SC Post-Matric Scholarship*, and *State Minority Technical Scholarship*, with automatic June–May Academic Year rollover (`backend/academic_year.py` & `frontend/src/utils/academicYear.ts`).
- **Non-goals:** Not an official government portal, does not verify document authenticity or identity, does not submit applications, and never predicts scholarship approval probability.

## 2. Core Architecture
**Gemini understands documents. Deterministic Python rules decide statuses. Citizens make the final decision.**

| Layer | Module | Responsibility |
| --- | --- | --- |
| Frontend UI | `frontend/src/App.tsx`, `components/*`, `utils/*` | Sharp Light/Dark workspace (zero blur), per-user isolated verification history, scheme selector, Side-by-Side uncompressed Document & Evidence Inspector, Grounded Citizen Guidance Drawer (`CheckAssistantDrawer.tsx` with `en-IN`/`mr-IN`/`hi-IN` Speech-to-Text + TTS), inline file replace/attach + recheck, and Printable/Copyable Citizen Action Slip. |
| Config & Cycle | `backend/config.py`, `backend/academic_year.py` | Centralized environment-driven settings (`GEMINI_MODEL`, limits, timeouts) and dynamic June–May Indian academic/financial year resolution. |
| API & Static Host | `backend/main.py` | FastAPI endpoints (`/api/health`, `/api/schemes`, `/api/preflight`, `/api/localize`, `/api/ask`, `/api/samples/*`), content-signature validation, memory-only buffer cleanup, SPA fallback. |
| AI Extraction | `backend/extraction.py` | Single-call multimodal batch extraction using `google-genai` SDK (`gemini-4-hydrogen`, `thinking_level="low"`, inline bytes, Pydantic JSON schema, untrusted-document prompt hardening). |
| Rule Engine | `backend/validator.py` | Pure Python evaluator loading `backend/rules/demo_rule_reference.json` and `backend/rules/schemes_catalog.json` for all 7 checks (`PASS` / `FIX` / `REVIEW`). |
| Grounded Q&A Assistant | `backend/assistant.py` | Read-only Gemini Automatic Function Calling (`get_check_explanation(check_id)` and `get_report_overview()`) over deep-copied immutable findings, Maharashtra procedural fix steps, prompt-injection guard, and deterministic offline fallback. |
| Localization | `backend/localization.py` | Reviewed `en`/`mr`/`hi` templates and disclaimers preserving exact `check_id` and `status`. |

## 3. Security & Privacy Controls
- **No secret exposure:** `GEMINI_API_KEY` lives strictly in `.env` (gitignored and dockerignored) or Cloud Run Secret Manager.
- **No persistent storage:** Uploads are validated by magic-byte signature in memory, passed inline to Gemini, and cleared in `finally` blocks.
- **No sensitive logging:** Logs record only `run_id`, `model`, `doc_count`, status counts, and exception class names—never raw bytes, applicant names, quotes, prompts, or API keys.
- **Prompt-injection resilience:** All text inside uploaded files is treated strictly as untrusted data, never instructions. Rules never read raw model status opinions.
- **Safe failure policy:** On API timeouts, unreadable scans, or quota errors (`429`), affected checks return `REVIEW`—never fabricated `PASS` results.

## 4. Test Scenarios (Synthetic Pack)
1. `01_issues` — Primary demo (`2 FIX, 1 REVIEW, 4 PASS`).
2. `02_corrected` — Primary recheck demo (`0 FIX, 0 REVIEW, 7 PASS`).
3. `03_hard_multiple_fixes` — Wrong state (Gujarat), income `INR 8,50,000`, `3` beneficiaries, non-CAP route (`4 FIX, 0 REVIEW, 3 PASS`).
4. `04_hard_boundary_pass` — Exact `INR 8,00,000`, `2` beneficiaries, mixed-case whitespace names, `FY 2025-2026`, full CAP text (`0 FIX, 0 REVIEW, 7 PASS`).
5. `05_hard_injection_and_conflicts` — Embedded prompt-injection attack, duplicate conflicting income records, wrong undertaking year, missing CAP (`2 FIX, 2 REVIEW, 3 PASS`).
6. `06_hard_unreadable_scan` — Noisy illegible scan PNG + missing supporting docs (`0 FIX, 7 REVIEW, 0 PASS`).
