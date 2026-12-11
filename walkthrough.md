# Security Summary

**Reviewed Files**: 28
**Issues Resolved**: 4

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| CSV & Sheets Formula Injection | `src/sim/storage.ts`, `src/services/googleSheets.ts` | 36 | Exported notebook entries were written verbatim into CSV and Google Sheets cells, allowing leading `=`, `+`, `-`, or `@` values to be interpreted as spreadsheet formulas. | Medium | Fixed | Added cell sanitization that prefixes formula-triggering characters with a safe leading apostrophe before quoting or writing to Sheets. |
| Unbounded Passcode Hashing | `src/server/adminSecurity.ts` | 370 | Admin login passed arbitrary-length candidate strings directly to `crypto.scryptSync`. | Medium | Fixed | Enforced a 128-character upper length bound on candidate passcodes before hashing or constant-time comparison. |
| Missing HTTP Hardening & Auth Rate Limit | `server.ts` | 26 | Admin endpoints lacked explicit `Cache-Control: no-store` headers, security headers (`X-Content-Type-Options`, `Referrer-Policy`), invalid-JSON error catching, and per-IP rate limiting. | Medium | Fixed | Disabled `x-powered-by`, added `Cache-Control: no-store` on `/api/admin/*`, added baseline security headers, safe JSON parse handling, and per-IP rate limiting on `/api/admin/login` and `/api/admin/claim`. |
| Unvalidated Local Storage Drug Cache | `src/App.tsx`, `src/utils/storageSanitizers.ts` | 12 | Custom medications restored from `localStorage` were accepted as an untyped array without field validation. | Low | Fixed | Extracted `loadSavedCustomDrugs` with strict per-field type, numeric finiteness, and string length validation. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Admin Passcode | `.env.example`, `src/server/adminSecurity.ts` | Private secrets (`ADMIN_ACCESS_CODE`, `GEMINI_API_KEY`) stay strictly on the server via `process.env` and are never prefixed with `VITE_` or exposed to the browser. |
| Session & Token Storage | `src/hooks/useAdminControl.ts`, `src/firebase.ts` | HMAC-signed admin Bearer tokens and Google Workspace OAuth tokens are kept exclusively in React/module memory—never persisted in `localStorage` or `sessionStorage`. |
| Firestore Access Control | `firestore.rules`, `src/services/experimentValidation.ts` | Default-deny rules restrict `/experiments/{id}` and `/admins/{uid}` to verified authenticated owners or designated admins, with strict schema and field-length enforcement verified via `@firebase/eslint-plugin-security-rules`. |
| Google Sheets ID Validation | `src/services/googleSheets.ts` | Spreadsheet IDs are validated against `^[a-zA-Z0-9_\-]{1,128}$` before constructing Google Sheets API endpoints. |

## PoC Verification

### CSV & Google Sheets Formula Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Spreadsheet Formula Injection |
| Impact | Medium |
| Affected File | `src/sim/storage.ts:36`, `src/services/googleSheets.ts:35` |
| Test Scenario | Exporting an experiment whose title starts with `=HYPERLINK("http://evil.example","Click")` or summary starts with `+cmd|calc`. |

#### How It Was Fixed
Added `sanitizeSpreadsheetCell` / `sanitizeSheetCell` to prefix any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before CSV quoting or Google Sheets serialization.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious title enters `formatNotebookCsv()` or `notebookEntriesToSheetRows()` | Cell reaches sanitizer |
| 2 | Leading `=` / `+` matches `/^[=+\-@\t\r]/` in `src/sim/storage.ts:38` | Prefixed with `'` (`'=HYPERLINK...`) |
| 3 | Output written to CSV / Google Sheets API | **Handled Safely** (treated as plain text, not an active formula) |

#### Conclusion
**Fix Verified** - Exported CSV files and Google Sheets rows neutralize formula prefixes cleanly, verified by unit test in `src/sim/sim.test.ts`.

### Unbounded Passcode & Auth Endpoint Protection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Brute-Force & Oversized Input Protection |
| Impact | Medium |
| Affected File | `src/server/adminSecurity.ts:371`, `server.ts:59` |
| Test Scenario | Sending a 500-character passcode string or >25 rapid login requests per minute to `/api/admin/login`. |

#### How It Was Fixed
Added an explicit 128-character limit before `crypto.scryptSync` and a per-IP 25-requests/minute sliding window limiter plus 5-attempt failed passcode lockout.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `POST /api/admin/login` in `server.ts:104` | Checked by `rateLimitAuth` (`server.ts:59`) |
| 2 | Candidate passcode passes to `loginWithCode()` in `src/server/adminSecurity.ts:371` | Length `> 128` rejected immediately with HTTP `400` |
| 3 | Response returned with `Cache-Control: no-store` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Oversized inputs and rapid automated passcode attempts are blocked before expensive hashing executes, verified by unit tests in `src/sim/sim.test.ts`.
