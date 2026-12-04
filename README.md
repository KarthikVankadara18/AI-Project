# Rostercheck

A React and FastAPI application for checking HR onboarding CSVs. Upload a file, inspect every flagged row, and download the clean records and error report. The project includes an editable frontend, a prebuilt copy served by FastAPI, four fictional datasets and a narrated two-minute screen recording.

## Run on Windows

Extract the ZIP and open a terminal in the `hr-data-validator` folder, alongside this README. Use Python 3.10 or later. The following commands work in Command Prompt and PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

MongoDB is optional. If it runs at `mongodb://localhost:27017/` (or at `MONGODB_URI`), uploads are saved to a Recent uploads list; if not, validation and exports work as normal and the history panel says it is off. Open <http://127.0.0.1:8000> and select **Load Sample Messy CSV**. The prebuilt React interface and its fonts are included. Only Python is required for this launch path. Press Ctrl+C in the terminal to stop the app.

### macOS and Linux

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

MongoDB is optional (see above); set `MONGODB_URI` to enable upload history.

## Assignment summary

The Darwinbox FDE1 take-home asks for a working web interface that cleans HR onboarding spreadsheets before import. The panel evaluates how the candidate handles messy data, chooses deterministic rules or AI, protects sensitive values and explains the end-to-end workflow. The brief provides no starter code, permits free or open-source frameworks and AI coding tools, and sets an estimated build time of 1.5–2 hours.

| What the brief asks for                                                                                                  | Where to see it                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload any CSV and supply an original messy sample                                                                       | Choose file, drag and drop, or use **Load Sample Messy CSV**.                                                                                                                                                                                                   |
| Check Name, Email, Phone, Aadhaar, Date of Joining, Department and duplicate employee IDs                                | Open **Validation rules**. Select a field in **Issues by field**, then use the arrow on a row to see its reasons.                                                                                                                                               |
| Mask Aadhaar in the UI and both exports. Handle missing and unexpected columns                                           | Inspect a row, or open **Map columns** to resolve an unfamiliar or ambiguous heading.                                                                                                                                                                           |
| Show health metrics, a department chart and two working exports                                                          | The dashboard shows checked, clean, review and pass-rate metrics. **Clean Records CSV** and **Error Report CSV** download the complete matching subsets, including rows outside the current filter or page.                                                     |
| Deliver a runnable folder or hosted link, a two-minute demo, the project with README and test data, and a short write-up | This folder is the runnable submission. Open `demo/rostercheck-demo.mp4` for the recording. The next sections cover the design, tests and future work. Submit the project ZIP or a GitHub/live URL through the assignment portal. A panel conversation follows. |

## Reproduce the demo

| File under `data/`            | Expected result                                                                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clean_onboarding.csv`        | 3 clean out of 3. Open CSV row 2 to see its normalized phone, date and masked Aadhaar.                                                                                                                               |
| `sample_messy.csv`            | 18 checked, 10 clean, 8 needing review, 11 individual issues and a 55.6% pass rate. CSV row 8 has both a short phone and a bad Aadhaar checksum. Rows 6 and 12 share an employee ID after trimming and case folding. |
| `edge_missing_department.csv` | Both rows need review because Department is absent. The extra Source note is excluded from the report.                                                                                                               |
| `edge_custom_headers.csv`     | Both rows initially need review. In **Map columns**, set **Department** to **7. Team label**, then **Apply mapping**. Both pass. The file uses semicolons and a UTF-8 byte-order mark.                               |

The names, contact examples and onboarding records were created for this exercise. The checksum-valid Aadhaar inputs reuse UIDAI's published test identifiers. Invalid cases deliberately alter the format, first digit or checksum. [UIDAI testing data](https://uidai.gov.in/en/data-and-download)

## How the problem was broken down

1. **Parse the file.** FastAPI reads the CSV body with a size limit, decodes the text, and picks its delimiter from the header. Python's CSV reader handles quoted cells, embedded delimiters and multiline fields.
2. **Resolve the columns.** Header matching ignores case, spaces and punctuation. Common aliases map automatically. Conflicting aliases require a selection. Unmapped required fields produce a reason for each affected row. Extra columns and their values are excluded from exports.
3. **Validate the batch.** Each field rule returns its cleaned value and a reason when it fails. A second pass finds duplicate employee IDs across the entire file. A row with any issue goes to review.
4. **Mask and report.** The service constructs display values before returning JSON. React receives masked Aadhaar values, builds its views from the report and generates both CSVs from that same masked data.

Every acceptance check has a repeatable outcome, so the running application uses deterministic Python rules. The runtime requires no AI model, paid API, credentials or external identity lookup. The checksum establishes structural consistency only. [Government e-governance validation guidance, Aadhaar field](https://cdnbbsr.s3waas.gov.in/s3c92a10324374fac681719d63979d00fe/uploads/2021/09/2021090182.pdf)

### Field policy

| Field           | Behaviour                                                                                                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Employee ID     | Required. Trims outer spaces and preserves leading zeros. Case-folded comparison flags every row that shares an ID.                                                                                                                                                                                                                              |
| Name            | Requires a letter. Accepts Unicode letters and combining marks, spaces, periods, hyphens and apostrophes. Collapses whitespace.                                                                                                                                                                                                                  |
| Email           | Checks a single address with a standard unquoted local part and a dotted domain. Trims spaces and lowercases the domain.                                                                                                                                                                                                                         |
| Phone           | Requires ten ASCII digits after removing common separators and an optional explicit `+91` prefix.                                                                                                                                                                                                                                                |
| Aadhaar         | Accepts twelve digits, optionally in four-digit groups, a first digit of 2–9, and a valid Verhoeff checksum. A well-shaped value is displayed as `XXXX-XXXX-7058`. Malformed input is fully masked and an empty input remains blank. Reuploading a masked export produces a specific reason because the check digit requires the original input. |
| Date of Joining | Converts a valid ISO date, an English month-name date, or an unambiguous numeric date to `YYYY-MM-DD`. For example, `03/04/2025` needs clarification and `18/02/2025` becomes `2025-02-18`. Future dates are accepted for planned onboarding.                                                                                                    |
| Department      | Required. Known aliases map to a canonical label, including `HR` → `Human Resources`. Other department labels are accepted and grouped case-insensitively.                                                                                                                                                                                       |

Blank cells and common placeholders such as `N/A`, `null` and `-` count as missing. CSV row numbers count logical records from 1, including the header. A quoted cell containing a line break remains part of one record. Blank lines are skipped during validation. A row of delimiters is checked as an empty record. Extra or missing cells flag a structural issue.

### Operational scope

- Supports comma, semicolon, tab and pipe delimiters, UTF-8 with or without a byte-order mark, UTF-16 with a byte-order mark, and Windows-1252. A header-only CSV produces an empty dashboard and header-only exports. Empty files, invalid quoting and binary spreadsheet formats return readable errors.
- Local prototype limits are 2 MiB, 10,000 data rows, 100 columns and 4,096 characters per cell. The original CSV bytes are not retained: parsed source rows and the validation report are saved in the MongoDB `hr_data_validator.uploads` collection. Aadhaar columns are masked before storage, and long number-like values elsewhere are redacted. The dashboard previews the first ten uploaded rows; saved uploads can be reopened from **Saved uploads**. Mapping changes on the current upload update its saved report.
- The database has no automatic retention policy in this prototype. Keep MongoDB local or configure appropriate access controls before using it with real employee data.
- The API marks validation responses `no-store`. Both exports use UTF-8 with a BOM, escape quoted cells, and neutralize spreadsheet-formula prefixes. The review CSV includes the source row number, normalized fields, issue count and all reasons. The other employee fields remain visible for HR review.
- The dashboard groups an entire row under **Review** if it fails any rule. More than one issue can belong to the same row. The department chart counts employees, while the field list counts issue occurrences.

## Edit and test

| Location                               | Purpose                                                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `backend/app/rules.py`                 | Field rules, aliases, date parsing, Aadhaar masking and checksum.                                     |
| `backend/app/validator.py`             | Parsing, column mapping, duplicate detection and report totals.                                       |
| `backend/app/main.py`                  | FastAPI routes, optional MongoDB history, serving the built frontend.                                 |
| `frontend/src/api/`                    | The only place that calls `fetch`.                                                                    |
| `frontend/src/hooks/`                  | `useValidation` (session state), `useAsyncData`, `useCountUp`.                                        |
| `frontend/src/lib/`                    | Constants, formatting helpers and CSV export (`csv.js`).                                              |
| `frontend/src/components/ui/`          | Reusable primitives: Button, Card, Dialog, Notice, Avatar, StatusBadge.                               |
| `frontend/src/components/layout/`      | App header and footer.                                                                                |
| `frontend/src/features/`               | One folder per screen: `welcome`, `dashboard`, `mapping`, `rules`, `history`.                         |
| `frontend/src/styles/`                 | `tokens.css` (colours, gradients, field colours) plus base, ui, layout, welcome and dashboard styles. |
| `frontend/dist/`                       | Built interface served at the FastAPI root.                                                           |
| `backend/tests/` and `frontend/tests/` | Repeatable API, validator and CSV-export tests.                                                       |

Keep the backend running on port 8000. To edit React with live reload, install Node.js 22.12 or later and run the following in a second terminal. Open the Vite address displayed in that terminal. Vite forwards `/api` requests to FastAPI.

```bash
cd frontend
npm ci
npm run dev
```

From the `frontend` directory, run `npm test` for the export tests and `npm run build` to refresh the bundled interface. To test Python on Windows, run the following from the project root.

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
cd backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

On macOS or Linux, use `.venv/bin/python` from the root and `../.venv/bin/python` inside `backend`. Automated tests cover the sample totals, checksum failures, duplicate groups, ambiguous dates, schema conflicts, missing values, malformed files, limits, masking across output fields and both export subsets. The browser walkthrough exercises file selection, mapping, filtering, row details and both download buttons.

### API

| Endpoint                       | Use                                                                                                                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`              | Service health.                                                                                                                                                  |
| `GET /api/rules`               | Field labels and rule descriptions.                                                                                                                              |
| `POST /api/sample`             | Validate the bundled messy dataset through the same pipeline as an uploaded file.                                                                                |
| `POST /api/validate`           | Send raw CSV bytes with `Content-Type: text/csv`. The optional `X-Column-Map` header contains JSON, such as `{"department":6}`, using zero-based column indices. |
| `GET /api/uploads`             | List the 20 most recent saved uploads.                                                                                                                           |
| `GET /api/uploads/{upload_id}` | Retrieve a saved upload's masked validation report.                                                                                                              |

## What to build next

For recurring sources, save named mapping profiles so an HR operator maps a partner's column headings once. For files with ambiguous dates, add an explicit per-upload date-order setting. For a shared deployment, add authenticated HR roles and an audit trail containing batch counts, rule versions and timestamps.
