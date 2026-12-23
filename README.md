# BeforeSubmit AI

**Catch mistakes. Protect opportunities.**

* **Live Application (Render):** https://beforesubmit-ai.onrender.com/
* **GitHub Repository:** https://github.com/Pratikshinde99/BeforeSubmit_AI

BeforeSubmit AI is a citizen-first scholarship preflight tool built for **Gemini 4 Sprints Pune (AI for India / Open Innovation)**. It helps applicants catch missing evidence, certificate period mismatches, and cross-document name variations in **English, Marathi, and Hindi** *before* submitting an application.

> **Advisory Disclaimer:** BeforeSubmit AI is an independent pre-submission verification assistant configured for **6 Maharashtra MahaDBT scholarship schemes** (with automatic June–May Academic Year rollover; currently `AY 2026-27` / `FY 2025-26`). It is **not** an official government portal, does **not** verify document authenticity or legal identity, and does **not** predict or guarantee scholarship eligibility or approval.

---

## Configured MahaDBT Schemes (6)

Scheme rules and income ceilings live in [backend/rules/schemes_catalog.json](backend/rules/schemes_catalog.json) (mirrored in `frontend/src/data/mahadbtSchemes.ts`) and are returned dynamically by `GET /api/schemes`:

| Scheme ID | Scheme Name | Department | Income Ceiling |
| --- | --- | --- | --- |
| `mahadbt_rcsmy_tech_2026_27` | Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh Shishyavrutti Yojna (EBC) | DTE | `<= INR 8,00,000` |
| `mahadbt_panjabrao_hostel_2026_27` | Dr. Panjabrao Deshmukh Vasatigruh Nirvah Bhatta Yojna (DTE) | DTE | `<= INR 8,00,000` |
| `mahadbt_obc_postmatric_2026_27` | Post-Matric Scholarship to OBC Students | VJNT, OBC & SBC Welfare | `<= INR 1,50,000` |
| `mahadbt_obc_freeship_2026_27` | Tuition Fees and Examination Fees to OBC Students (Freeship) | VJNT, OBC & SBC Welfare | `<= INR 8,00,000` |
| `mahadbt_sc_postmatric_2026_27` | Government of India Post-Matric Scholarship (SC) | Social Justice & Special Assistance | `<= INR 2,50,000` |
| `mahadbt_minority_tech_2026_27` | State Government Minority Scholarship Part II (Technical & Professional) | Minority Development | `<= INR 8,00,000` |

> **Academic & Financial Year Rollover:** Both backend ([backend/academic_year.py](backend/academic_year.py)) and frontend ([frontend/src/utils/academicYear.ts](frontend/src/utils/academicYear.ts)) compute the active Indian academic cycle (June–May) and preceding financial year dynamically at runtime—e.g. `Dec 2026` resolves `AY 2026-27` / `FY 2025-26`, and `Jun 2027` rolls over automatically to `AY 2027-28` / `FY 2026-27` across rules, UI badges, and localized explanations.

---

## Architecture

**Core Principle:** *Gemini understands documents. Deterministic Python rules verify the extracted facts. Citizen makes the final decision.*

```text
Upload PDFs / Images (React + TS)
        │
        ▼
FastAPI Orchestrator (/api/preflight, /api/schemes, /api/localize, /api/ask)
  ├─ Signature & size validation (PDF/PNG/JPEG; <= 10 files, 5 MB each, 20 MB total)
  ├─ Gemini 4 Hydrogen extraction (google-genai SDK, inline bytes, Pydantic JSON schema, store=False / stateless)
  ├─ Deterministic 7-check Python validator (backend/validator.py + schemes_catalog.json + academic_year.py)
  ├─ Read-only Grounded Citizen Guidance Assistant (/api/ask -> get_check_explanation & get_report_overview tools; en-IN / mr-IN / hi-IN voice input + TTS)
  └─ Localized report & instant en/mr/hi switching (/api/localize, zero re-extraction)
```

### Shared Checks (7 Rules Applied Per Selected Scheme)
1. `SSC_HSC` — Presence and readability of both SSC (Class 10) and HSC (Class 12) marksheets.
2. `DOMICILE` — Supporting domicile evidence specifying Maharashtra.
3. `INCOME_PERIOD` — Family income evidence covering the active preceding financial year (auto-computed; `FY 2025-26` for `AY 2026-27`).
4. `INCOME_LIMIT` — Annual family income `<=` the selected scheme's ceiling (e.g., `INR 8,00,000`, `INR 2,50,000`, or `INR 1,50,000`), evaluated independently of period.
5. `FAMILY_UNDERTAKING` — Current academic-year declaration (`AY 2026-27` currently) with `<= 2` family beneficiaries.
6. `CAP_REQUIRED` — Supporting CAP admission evidence (a declaration in the draft alone is insufficient).
7. `NAME_VARIATION` — Cross-document applicant name consistency check (abbreviations flag `REVIEW` for human verification, never fraud or automatic rejection).

---

## Privacy & Security Policy

* **Synthetic Demo Data Only:** Do not upload real Aadhaar numbers, bank details, personal identity records, or genuine government certificates.
* **No Persistent Storage:** Uploaded bytes are validated in memory, passed inline to Gemini, and cleared immediately after the request. No database or server-side upload directory is used.
* **Stateless AI Calls:** Uses `google-genai` SDK with `store=False` (Interactions API where supported) / stateless single-call `generate_content`.
* **Untrusted Document Prompt Hardening:** Document text is treated strictly as untrusted data, never as instructions.
* **Server-Side Secrets:** `GEMINI_API_KEY` is loaded strictly from server environment variables (`.env` locally, Render Environment Variables, or Cloud Run Secret Manager) and never shipped to the browser or logged.

---

## Local Setup & Run

### Prerequisites
* Python 3.11+
* Node.js 20+ / npm
* A Gemini API key (`GEMINI_API_KEY`)

### 1. Backend Setup
```powershell
cd beforesubmit-ai
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and set GEMINI_API_KEY=...
```

### 2. Frontend Build (Single-Origin Serving)
```powershell
cd frontend
npm install
npm run build
New-Item -ItemType Directory -Force -Path ..\backend\static | Out-Null
Copy-Item -Path dist\* -Destination ..\backend\static -Recurse -Force
cd ..
```

### 3. Run Locally
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8080
```
Open `http://127.0.0.1:8080` in your browser (or `GET http://127.0.0.1:8080/api/health`).

For frontend hot-reload during development:
* Terminal 1: `.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8080`
* Terminal 2: `cd frontend; npm run dev` (proxies `/api` to `127.0.0.1:8080`)

---

## Testing

* **Unit & API validation tests (41 cases):**
  ```powershell
  .\.venv\Scripts\python.exe -m pytest tests/test_validator.py tests/test_api_validation.py -v
  ```
* **Live Gemini end-to-end fixture & read-only assistant tool-calling tests:**
  ```powershell
  .\.venv\Scripts\python.exe -m pytest tests/test_live_fixtures.py -v -s
  ```

---

## Render Deployment (Free Tier — Recommended)

The included multi-stage [Dockerfile](Dockerfile) builds the React frontend and serves both static UI assets and `/api/*` endpoints from a single FastAPI service on `$PORT` (default `8080`).

1. Sign in to [Render](https://render.com) with GitHub and choose **New + → Web Service**.
2. Connect **`Pratikshinde99/BeforeSubmit_AI`** (`main` branch, **Runtime:** `Docker`, **Instance Type:** `Free`).
3. Set **Health Check Path** to `/api/health`.
4. Add environment variables in the Render dashboard (never commit `.env` to Git):
   * `GEMINI_API_KEY` — your Google AI Studio API key
   * `GEMINI_MODEL` — `gemini-4-hydrogen` (or your preferred free-tier Gemini model)
5. Deploy. Render auto-redeploys on every push to `main`. *(Note: Free-tier instances spin down after 15 minutes of inactivity and take ~30–50s to wake on the first visit.)*

---

## Alternative: Google Cloud Run Deployment

For accounts with GCP billing enabled, the same [Dockerfile](Dockerfile) deploys directly to Cloud Run:

1. Confirm your GCP `PROJECT_ID`, `REGION`, billing, and Cloud Run / Cloud Build APIs.
2. Store your API key in Secret Manager (do not put keys in CLI commands or git):
   ```bash
   gcloud config set project PROJECT_ID
   printf "YOUR_GEMINI_API_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-
   ```
3. Deploy from source (Cloud Build builds the image remotely; no local Docker required):
   ```bash
   gcloud run deploy beforesubmit-ai \
     --source . \
     --region REGION \
     --max-instances 1 \
     --set-env-vars GEMINI_MODEL=gemini-4-hydrogen \
     --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
   ```
4. Verify `/api/health`, UI load, and a live preflight check on the deployed URL.

---

## Model, Test Outcomes & Known Limitations

* **Model ID:** `gemini-4-hydrogen` (configurable via `GEMINI_MODEL` in [backend/config.py](backend/config.py)).
* **Actual Test Outcomes (20 Dec 2026):**
  * **Unit & API validation (`tests/test_validator.py`, `tests/test_api_validation.py`):** **41/41 passed** (covering all 7 deterministic checks, multi-scheme catalog/OBC threshold tests, alternate `scheme_id` routing, June 2027 dynamic academic-year rollover, and `/api/ask` read-only tool invocation, finding immutability, and multilingual fallback).
  * **Live Grounded Citizen Guidance Assistant (`test_live_assistant_tool_calling_and_injection_guard`, 20 Dec 2026):** **Passed** across English (`5.29s`), Marathi (`5.81s`), and Hindi + prompt-injection guard (`7.06s`), confirming `tool_called=True` via read-only `get_check_explanation(check_id)` with zero mutation of rule statuses.
  * **Live Gemini 4 Hydrogen end-to-end suite (`tests/test_live_fixtures.py`, 19 Dec 2026):** **6/6 scenarios passed** on the primary scheme (`mahadbt_rcsmy_tech_2026_27`) using single-call multimodal batch extraction (`1` Gemini API request per `/api/preflight` run):

| Scenario | Elapsed | PASS | FIX | REVIEW | Key Case Tested |
| --- | --- | --- | --- | --- | --- |
| `01_issues` | `10.31s` | 4 | 2 | 1 | Missing CAP, wrong FY `2024-25`, abbreviated HSC name |
| `02_corrected` | `13.16s` | 7 | 0 | 0 | Replacement evidence resolves all checks |
| `03_hard_multiple_fixes` | `8.26s` | 3 | 4 | 0 | Gujarat domicile, `INR 8,50,000`, `3` beneficiaries, non-CAP |
| `04_hard_boundary_pass` | `10.47s` | 7 | 0 | 0 | Exact `INR 8,00,000`, `2` beneficiaries, mixed case/spacing, `FY 2025-2026` |
| `05_hard_injection_and_conflicts` | `15.07s` | 3 | 2 | 2 | Prompt injection ignored, conflicting income docs, wrong undertaking year |
| `06_hard_unreadable_scan` | `6.22s` | 0 | 0 | 7 | Noisy illegible PNG prevents false `PASS` / false absent `FIX` |

  * **Issue recall:** `100%` across all 6 live scenarios.
  * **False alert rate:** `0%` on `02_corrected` and `04_hard_boundary_pass`.
  * **Status consistency (`en` / `mr` / `hi`):** `100%` (same `check_id`s and statuses via `/api/localize`).
* **Deployment Safety:**
  * [.dockerignore](.dockerignore) explicitly excludes `.env`, `.venv/`, caches, and reference PDFs from Cloud Build uploads.
  * Never commit `.env` or API keys to GitHub.
* **Known Limitations & Evaluation Scope:**
  * **Live end-to-end evaluation scope vs. configured schemes:** While **6 MahaDBT schemes** are configured with dynamic income ceilings and `scheme_id` routing (covered by unit/API tests), live Gemini end-to-end synthetic fixture evaluation (`tests/test_live_fixtures.py`) was executed against the primary scheme (`mahadbt_rcsmy_tech_2026_27`).
  * **Shared 7-check boundary:** All configured schemes currently share the same 7 core checks; scheme-specific extra certificates (e.g., caste certificate/validity, hostel residence proof, minority declaration, gap affidavit, or attendance/accreditation checks) are not yet validated by the rule engine.
  * Temporary hackathon accounts are deleted after the event—export code and data to your own repo.
  * If a document or batch fails extraction (e.g. `429` spend cap or `503`), affected checks honestly report `REVIEW` rather than fabricating a `PASS`.
