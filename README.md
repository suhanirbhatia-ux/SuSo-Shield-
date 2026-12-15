# SuSo Shield

SuSo Shield is an offline-first email phishing forensics workbench. Analyze a raw email or `.eml` file, inspect header, URL, and message-content indicators with exact quoted evidence, review a deterministic risk score with clear reasons, and download a PDF report. The web app does not open suspicious links or execute attachments.

## Features

- **Analyze an email:** upload an `.eml` file (up to 5 MiB) or paste RFC 5322 email text.
- **Inspect message details:** parse sender, recipient, subject, date, raw headers, plain-text and HTML bodies, and attachment metadata.
- **Review authentication and routing:** display SPF, DKIM, and DMARC information from uploaded headers as unverified; inspect `Received` routing information and inconsistencies.
- **Inspect URLs offline:** identify IP-literal hosts, deceptive user information, lookalike or punycode domains, shorteners, encoded paths, suspicious redirect parameters, and visible-text versus link-target mismatches. URL findings are shown as text; destinations are not fetched.
- **Inspect message wording:** find configured indicators such as credential requests, urgency, threats, account verification, payment requests, and attachment references, with quoted evidence.
- **Understand the score:** calculate a repeatable 0–100 risk score and LOW, MEDIUM, HIGH, or CRITICAL level from findings. Duplicate finding IDs are counted once and the score is capped at 100.
- **Review and export:** browse the dashboard sections for risk, headers, URLs, content, reasons, and limitations, then download a PDF forensic report for that analysis.
- **Check backend health:** use the UI health check to see whether the API is reachable.
- **Scan a connected mailbox (optional):** read a limited number of recent messages through IMAP without marking them as seen, then return standard analysis results.
- **Use the Chrome extension (optional):** scan an open Gmail or Outlook Web message. Click Guard marks links only when the backend has reported a matching URL finding; higher-risk findings show a warning. The extension never follows links automatically.

## How analysis works

```text
.eml upload or pasted email
            |
            v
    MIME and header parser
            |
            v
 header + URL + content analyzers
            |
            v
 deterministic scoring and reasons
            |
            v
dashboard result + retained report data
            |
            v
       PDF download
```

Both upload and paste input use the same backend analysis pipeline. Analysis is local and rule-based: there is no LLM, live DNS lookup, DKIM cryptographic verification, URL fetching, or redirect following. Authentication results found in submitted email are not treated as independently verified proof. Completed analysis responses are retained locally by the backend for a limited time, so report links continue to work across backend restarts until their results expire.

## Project layout

- `frontend/` — React and Vite single-page dashboard.
- `backend/` — FastAPI API, MIME parser, analyzers, scoring, PDF generation, optional IMAP mailbox integration, and tests.
- `suso-extension/` — unpacked Chrome Manifest V3 extension for Gmail and Outlook Web.

## Run locally

Use Python 3.10+ and Node.js 20.19+ or 22.12+ for the current Vite setup.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

The API listens at `http://localhost:8000`. The health endpoint is `GET /api/health`.

### Frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend defaults to `http://localhost:8000` for its API. To use another API host, create `frontend/.env.local` with:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

### Chrome extension (optional)

1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Select **Load unpacked** and choose the repository's `suso-extension/` directory.
3. Copy the extension ID from its card.
4. Set `EXTENSION_ORIGIN=chrome-extension://<extension-id>` in `backend/.env` (start from `backend/.env.example`) and restart the API.
5. Open a message in Gmail or Outlook Web, select the extension, and choose **Scan this email**. The popup's **Backend URL** setting can be changed if needed.

The extension requests permission for the configured backend host. Click Guard is enabled by default and can be turned off from the popup.

### IMAP mailbox scan (optional)

Set these values in `backend/.env` to enable mailbox scanning:

```dotenv
IMAP_HOST=imap.example.com
IMAP_USER=mailbox@example.com
IMAP_APP_PASSWORD=your-mailbox-app-password
```

Use an app password when the provider requires one. The mailbox endpoint reads up to 50 recent messages (10 by default), leaves their seen state unchanged, and returns regular analysis results. If configuration is missing, it responds with a mailbox configuration error.

## API

The four core endpoints and their request/response schemas are frozen by the project contract:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend health status. |
| `POST` | `/api/analyze/upload` | Analyze a `.eml` multipart upload using form field `file` (maximum 5 MiB). |
| `POST` | `/api/analyze/text` | Analyze JSON `{ "raw_email": "..." }`. |
| `GET` | `/api/report/{analysis_id}` | Download the PDF while the analysis result remains within its retention period. |

The current code also includes these optional integrations:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/inbox/scan` | Scan recent messages from the configured IMAP mailbox. JSON body: `{ "limit": 10 }` (allowed range 1–50). |
| `POST` | `/extension/analyze` | Analyze an extension email payload (`subject`, `sender`, `body`, `links`, and optional `headers`). |

The API returns structured JSON errors for handled failures. Upload validation covers unsupported extensions, empty files, and the 5 MiB size limit. The web client sends suspicious URL strings as plain text and does not offer a link preview.

## Report retention

The backend stores only the finished `AnalysisResponse` JSON needed to recreate a report. It does not persist raw email text, uploaded file bytes, or attachment contents. The SQLite file is local, unencrypted, and sensitive because report results can contain sender, recipient, subject, and evidence quotes. The backend creates it under `backend/data/` with owner-only permissions where the operating system supports them. The root `.gitignore` excludes the database and its SQLite WAL files.

| Setting | Default | Behavior |
| --- | --- | --- |
| `ANALYSIS_RETENTION_HOURS` | `24` | Retain reports for an integer number of hours from 1 through 720. Invalid values use 24 hours. |
| `ANALYSIS_MAX_ROWS` | `500` | Maximum number of stored reports; oldest results are removed first. |
| `ANALYSIS_DB_PATH` | `backend/data/analyses.db` | Optional path to the SQLite file. |

When a report expires, its ID behaves like an unknown ID: `GET /api/report/{analysis_id}` returns HTTP 404 with the standard `REPORT_NOT_FOUND` error. If the database cannot be opened or written, the backend falls back to in-memory storage and reports are lost when that process stops.

Run maintenance commands from `backend/`:

```powershell
python -m app.store --stats
python -m app.store --purge-expired
python -m app.store --purge-all
```

`--purge-all` asks for the word `YES` before deleting stored reports. Stats show only the count, storage mode, and retention period.

## Development checks

Run the backend test suite from `backend/`:

```powershell
python -m pytest
```

Run the frontend production build from `frontend/`:

```powershell
npm run build
```

Run frontend lint checks with `npm run lint`.

## Limitations

- SPF, DKIM, and DMARC are read from message headers; SuSo Shield does not perform live DNS checks or cryptographic DKIM verification.
- URL and redirect indicators are evaluated offline as strings. A warning does not confirm that a URL is active or malicious.
- Risk scores are deterministic indicators, not calibrated probabilities or proof of intent.
- Uploaded email headers can be forged. Authentication results in those headers remain unverified.
- Reports expire after the configured retention period. The database is local plaintext, not encrypted; deleting `backend/data/` erases saved reports.
- Multiple backend instances need a shared store to share report IDs. The current local SQLite store is intended for this MVP deployment.
- IMAP scanning requires user-supplied mailbox host, username, and credentials. Keep secrets in `backend/.env`; do not commit that file.
- Gmail and Outlook Web page structure can change, which may require extension selector updates.
