# BeforeSubmit AI

**Catch mistakes. Protect opportunities.**

* **Live Application (Google Cloud Run):** https://beforesubmit-ai-921648663807.asia-south1.run.app
* **GitHub Repository:** https://github.com/Pratikshinde99/BeforeSubmit_AI

BeforeSubmit AI is a citizen-first scholarship preflight tool built for **Gemini 4 Sprints Pune (AI for India / Open Innovation)**. It helps applicants catch missing evidence, certificate period mismatches, and cross-document name variations in **English, Marathi, and Hindi** *before* submitting an application.

> **Advisory Disclaimer:** BeforeSubmit AI is an independent preflight helper for a single scoped demonstration (*Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh Shishyavrutti Yojna — Technical Education*, fresh application, first-semester BE, AY 2026-27). It is **not** an official government portal, does **not** verify document authenticity or identity, and does **not** predict or guarantee scholarship eligibility or approval.

---

## Architecture

**Core Principle:** *Gemini understands documents. Deterministic Python rules verify the extracted facts. Citizen makes the final decision.*

```text
Upload PDFs / Images (React + TS)
        │
        ▼
FastAPI Orchestrator (/api/preflight)
  ├─ Signature & size validation (PDF/PNG/JPEG; <= 10 files, 5 MB each, 20 MB total)
  ├─ Gemini 4 Hydrogen extraction (google-genai SDK, inline bytes, Pydantic JSON schema, store=False / stateless)
  ├─ Deterministic 7-rule Python validator (backend/validator.py + rules/demo_rule_reference.json)
  └─ Localized report & instant en/mr/hi switching (/api/localize, zero re-extraction)
```

### Scoped Checks (7 Rules)
1. `SSC_HSC` — Presence and readability of both SSC (Class 10) and HSC (Class 12) marksheets.
2. `DOMICILE` — Supporting domicile evidence specifying Maharashtra.
3. `INCOME_PERIOD` — Family income evidence covering FY `2025-26` (demo assumption for AY `2026-27`).
4. `INCOME_LIMIT` — Annual family income `<= INR 8,00,000` (evaluated independently of period).
5. `FAMILY_UNDERTAKING` — Current-year (`2026-27`) declaration with `<= 2` family beneficiaries.
6. `CAP_REQUIRED` — Supporting CAP admission evidence (a declaration in the draft alone is insufficient).
7. `NAME_VARIATION` — Cross-document applicant name consistency check (abbreviations flag `REVIEW` for human verification, never fraud or automatic rejection).

---

## Privacy & Security Policy

* **Synthetic Demo Data Only:** Do not upload real Aadhaar numbers, bank details, personal identity records, or genuine government certificates.
* **No Persistent Storage:** Uploaded bytes are validated in memory, passed inline to Gemini, and cleared immediately after the request. No database or server-side upload directory is used.
* **Stateless AI Calls:** Uses `google-genai` SDK with `store=False` (Interactions API where supported) / stateless single-call `generate_content`.
* **Untrusted Document Prompt Hardening:** Document text is treated strictly as untrusted data, never as instructions.
* **Server-Side Secrets:** `GEMINI_API_KEY` is loaded strictly from server environment variables (`.env` locally or Cloud Run Secret Manager) and never shipped to the browser or logged.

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

* **Unit & API validation tests (32 cases):**
  ```powershell
  .\.venv\Scripts\python.exe -m pytest tests/test_validator.py tests/test_api_validation.py -v
  ```
* **Live Gemini end-to-end fixture integration test (`01_issues` & `02_corrected`):**
  ```powershell
  .\.venv\Scripts\python.exe -m pytest tests/test_live_fixtures.py -v -s
  ```

---

## Google Cloud Run Deployment

The included multi-stage [Dockerfile](Dockerfile) builds the React frontend and serves both static UI assets and `/api/*` endpoints from a single FastAPI service on port `8080`.

1. Confirm your event GCP `PROJECT_ID`, `REGION`, billing, and Cloud Run / Cloud Build APIs with mentors.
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
* **Actual Test Outcomes (19 Dec 2026):**
  * **Unit & API validation (`tests/test_validator.py`, `tests/test_api_validation.py`):** 35/35 passed.
  * **Live Gemini 4 Hydrogen end-to-end suite (`tests/test_live_fixtures.py`):** **6/6 scenarios passed** using single-call multimodal batch extraction (`1` Gemini API request per `/api/preflight` run):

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
* **Known Limitations:**
  * Scoped strictly to 7 checks for one MahaDBT Technical Education fresh BE scenario (AY 2026-27); does not evaluate institution/course accreditation, attendance, gap years, or other schemes.
  * Temporary hackathon accounts are deleted after the event—export code and data to your own repo.
  * If a document or batch fails extraction (e.g. `429` spend cap or `503`), affected checks honestly report `REVIEW` rather than fabricating a `PASS`.
