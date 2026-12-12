# Security Summary

**Reviewed Files**: 36
**Issues Resolved**: 12

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Tracked Firebase Config Key (`commit cca3208d`) | `.gitignore`, `src/firebase.ts`, `src/utils/firebaseConfig.ts` | 11 | `firebase-applet-config.json` (containing the Firebase Web API key) was untracked in `.gitignore` and statically imported, causing it to be committed to GitHub and flagged by Secret Scanning. | High | Needs Follow-Up | Ignored `firebase-applet-config.json` in `.gitignore`, added `firebase-applet-config.example.json` and `VITE_FIREBASE_*` placeholders in `.env.example`, and refactored `src/firebase.ts` to read `VITE_FIREBASE_*` env vars first with an optional local-file fallback. Manual action still needed on Google Cloud Console (restrict or rotate the exposed key) and GitHub (close/resolve alert for commit `cca3208d`). |
| Unvalidated Sheets Cell Range & Created ID | `src/services/googleSheets.ts` | 165 | `readSheetValues` interpolated `cellRange` without format validation and `createPharmaSpreadsheet` reused the returned `spreadsheetId` without re-validating it. | Low | Fixed | Added `assertValidCellRange()` (`^[A-Z]{1,3}[1-9][0-9]{0,4}:[A-Z]{1,3}[1-9][0-9]{0,4}$`), trimmed tab/title lengths, and enforced `assertValidSpreadsheetId()` on created IDs. |
| Raw Config Access in Dev & Unthrottled Verify Route | `server.ts` | 140 | `POST /api/admin/verify` did not share the stricter auth limiter, and dev middleware did not explicitly block direct requests to `.env*`, `firestore.rules`, or `server.ts`. | Low | Fixed | Applied `rateLimitAuth` to `/api/admin/verify`, added `X-DNS-Prefetch-Control` and `X-Permitted-Cross-Domain-Policies` headers, and blocked direct HTTP access to raw `.env*`, rule, and server files in dev mode. |
| Global Admin Lockout Denial-of-Service | `src/server/adminSecurity.ts`, `server.ts` | 393 | Failed admin login attempts incremented a single global counter, allowing one client to lock out legitimate administrators across the platform. | High | Fixed | Replaced the global counter with a bounded per-IP attempt map (`MAX_IP_ENTRIES = 2000`) keyed by client IP. |
| Missing Admin Token Revocation on Logout | `src/server/adminSecurity.ts`, `server.ts` | 332 | Logging out of the admin session cleared browser state, but previously issued Bearer tokens remained accepted until natural expiry. | Medium | Fixed | Added a unique `jti` per issued token and a bounded `revokedJtis` blocklist checked during `verifyToken()` and populated on `POST /api/admin/logout`. |
| Unbounded API & Missing Probe/Cache Controls | `server.ts` | 56 | Public `/api/*` routes lacked a global rate limiter, `/api/health` readiness endpoint, COOP popup header for OAuth, and static asset cache directives. | Medium | Fixed | Added bounded per-IP `rateLimitApi` (`120 req/min`) with `Retry-After`, `/api/health`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, and immutable caching for `/assets`. |
| Incomplete Firestore Module Allowlist & Unbounded Queries | `firestore.rules`, `src/services/experimentsStore.ts` | 64 | Newer simulation modules (`galenic`, `solutions`, `instrumental`, `biochemistry`) were rejected by rules or coerced to `titration`, and listeners had no `limit(...)`. | Medium | Fixed | Synchronized all 9 module IDs across `firebase-blueprint.json`, `firestore.rules`, validation, and notebook builders, added `limit(100)` to queries, and deployed updated rules. |
| Shared Browser Storage Across Accounts | `src/utils/customCompoundsStorage.ts`, `src/utils/storageSanitizers.ts`, `src/App.tsx` | 29 | Custom molecules and drugs persisted in `localStorage` shared the same keys across different signed-in accounts on a shared browser. | Low | Fixed | Scoped `localStorage` keys by authenticated user ID (`v2_<uid>`) with validated sanitization and one-time legacy key migration. |
| CSV & Sheets Formula Injection | `src/sim/storage.ts`, `src/services/googleSheets.ts` | 36 | Exported notebook entries were written verbatim into CSV and Google Sheets cells, allowing leading `=`, `+`, `-`, or `@` values to execute as formulas. | Medium | Fixed | Added cell sanitization prefixing formula-triggering characters with `'` before quoting or writing to Sheets. |
| Unbounded Passcode Hashing | `src/server/adminSecurity.ts` | 431 | Admin login could receive arbitrary-length candidate strings before `crypto.scryptSync`. | Medium | Fixed | Enforced a 128-character upper length bound before hashing or constant-time comparison. |
| Missing HTTP Hardening & Auth Rate Limit | `server.ts` | 31 | Admin endpoints lacked explicit `Cache-Control: no-store`, baseline security headers, invalid-JSON handling, and auth rate limiting. | Medium | Fixed | Disabled `x-powered-by`, added `Cache-Control: no-store` on `/api/admin/*`, security headers, JSON error catching, and per-IP `rateLimitAuth` (`25 req/min`). |
| Unvalidated Local Storage Drug Cache | `src/App.tsx`, `src/utils/storageSanitizers.ts` | 12 | Custom medications restored from `localStorage` were accepted without per-field validation. | Low | Fixed | Extracted `loadSavedCustomDrugs` with strict type, finiteness, and string length validation. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Admin Passcode | `.env.example`, `.gitignore`, `src/server/adminSecurity.ts` | Private secrets (`ADMIN_ACCESS_CODE`, `ADMIN_SESSION_SECRET`, `GEMINI_API_KEY`) stay strictly on the server via `process.env` and are never exposed to the browser; `firebase-applet-config.json` and `.env*` are excluded from Git tracking. |
| Session & Token Storage | `src/hooks/useAdminControl.ts`, `src/firebase.ts` | HMAC-signed admin Bearer tokens (with `jti` revocation) and Google Workspace OAuth tokens are kept exclusively in React/module memory. |
| Firestore Access Control | `firestore.rules`, `src/services/experimentValidation.ts` | Default-deny rules restrict `/experiments/{id}` and `/admins/{uid}` to verified authenticated owners or designated admins, validated with `@firebase/eslint-plugin-security-rules` and deployed. |
| Google Sheets ID & Range Validation | `src/services/googleSheets.ts` | Spreadsheet IDs are validated against `^[a-zA-Z0-9_\-]{1,128}$` and A1 cell ranges against `^[A-Z]{1,3}[1-9][0-9]{0,4}:[A-Z]{1,3}[1-9][0-9]{0,4}$` before constructing Google Sheets API URLs. |
| Upstream Transitive Packages | `package.json`, `bun.lock` | `bun audit` flagged 4 transitive advisories inside unused Firebase legacy compat sub-packages (`@firebase/firestore-compat`, `@firebase/database-compat`); the app imports only modular `firebase/auth` and `firebase/firestore` client SDKs, so those compat code paths are not bundled. |

## PoC Verification

### Firebase Environment Isolation & Exclusion from Git
#### Summary
| Field | Value |
|---|---|
| Issue Type | Secret File Tracked in Source Control |
| Impact | High |
| Affected File | `.gitignore:9`, `src/firebase.ts:11`, `src/utils/firebaseConfig.ts:37` |
| Test Scenario | Building and initializing Firebase in a clean repository clone without `firebase-applet-config.json` committed, using `VITE_FIREBASE_*` environment variables, and verifying placeholder strings like `MY_FIREBASE_API_KEY` are rejected. |

#### How It Was Fixed
Added `firebase-applet-config.json` to `.gitignore`, created secret-free `firebase-applet-config.example.json` and `VITE_FIREBASE_*` declarations in `.env.example`, and replaced the hard static JSON import in `src/firebase.ts` with `resolveFirebaseConfig()` + optional `import.meta.glob`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Clean build runs without `firebase-applet-config.json` in Git | `import.meta.glob('../firebase-applet-config.json', { eager: true })` returns `{}` without build failure |
| 2 | `resolveFirebaseConfig()` (`src/utils/firebaseConfig.ts:37`) evaluates `VITE_FIREBASE_*` env vars | Environment values take precedence; missing or placeholder values throw a clear configuration error |
| 3 | Local AI Studio workspace retains ignored `firebase-applet-config.json` | Fallback loads local config seamlessly while Git ignores the file (**Handled Safely**) |

#### Conclusion
**Fix Verified** - Future Git pushes exclude `firebase-applet-config.json` while both environment-configured CI/production builds and local workspace previews initialize cleanly, verified by unit tests in `src/sim/sim.test.ts`.

### Google Sheets Range & ID Validation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated API Path & Query Parameters |
| Impact | Low |
| Affected File | `src/services/googleSheets.ts:29`, `src/services/googleSheets.ts:37`, `src/services/googleSheets.ts:176` |
| Test Scenario | Passing `../etc/passwd` as `spreadsheetId` or `A1:G100?alt=json` / `=IMPORTXML()` as `cellRange` into the Google Sheets client helpers. |

#### How It Was Fixed
Added strict allowlist regex checks (`assertValidSpreadsheetId()` and `assertValidCellRange()`) before encoding Google Sheets API URLs.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malformed ID or range arrives at `readSheetValues()` (`src/services/googleSheets.ts:176`) | Passed to `assertValidSpreadsheetId()` and `assertValidCellRange()` |
| 2 | Regex check fails (`src/services/googleSheets.ts:31`, `src/services/googleSheets.ts:39`) | Throws immediately before `encodeURIComponent` or `fetch()` |
| 3 | Result | **Handled Safely** (no outbound request issued) |

#### Conclusion
**Fix Verified** - Path-traversal IDs and arbitrary range strings are rejected prior to network dispatch, verified by unit tests in `src/sim/sim.test.ts`.

### Multi-User Per-IP Lockout Isolation & Token Revocation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Lockout DoS & Post-Logout Token Reuse |
| Impact | High |
| Affected File | `src/server/adminSecurity.ts:393`, `src/server/adminSecurity.ts:332`, `server.ts:150` |
| Test Scenario | Sending 5 invalid admin passcodes from IP `203.0.113.10`, then verifying IP `198.51.100.42` can still sign in, and verifying a revoked token after logout fails validation. |

#### How It Was Fixed
Replaced the single global failure counter with a bounded per-IP `ipAttempts` map and added unique `jti` claims checked against a bounded `revokedJtis` map populated during `POST /api/admin/logout`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | 5 wrong codes from IP A arrive at `loginWithCode()` (`src/server/adminSecurity.ts:393`) | `ipAttempts.get('203.0.113.10')` reaches lockout (`429`) |
| 2 | Valid login from IP B arrives at `loginWithCode(..., '198.51.100.42')` | IP B has an independent clean entry and receives a signed token (`200`) |
| 3 | Logout calls `revokeToken(authHeader)` (`server.ts:151`) and token is replayed | `verifyToken()` matches `revokedJtis` (`src/server/adminSecurity.ts:322`) and returns `{ valid: false }` (**Handled Safely**) |

#### Conclusion
**Fix Verified** - Per-IP lockout prevents one user from locking out others, and logged-out admin tokens cannot be reused, confirmed by unit tests in `src/sim/sim.test.ts`.

### Firestore 9-Module Schema Alignment & Query Bounds
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Validation Coverage & Unbounded Queries |
| Impact | Medium |
| Affected File | `firestore.rules:64`, `src/services/experimentsStore.ts:83`, `src/services/experimentValidation.ts:15` |
| Test Scenario | Submitting and reading experiment records across all 9 simulation modules (`titration`, `purity`, `solutions`, `instrumental`, `galenic`, `pk`, `kinetics`, `formulation`, `biochemistry`). |

#### How It Was Fixed
Synchronized all 9 module identifiers across `firebase-blueprint.json`, `firestore.rules`, `experimentValidation.ts`, `googleSheets.ts`, and `notebookEntryBuilder.ts`, added `limit(100)` to Firestore `onSnapshot` queries, and deployed the rules.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `buildNotebookEntryFromState()` builds an entry for each of the 9 modules | Preserves exact `entry.module` ID |
| 2 | `sanitizeExperimentPayload()` validates bounds and module membership | Returns sanitized payload within `firebase-blueprint.json` limits |
| 3 | `firestore.rules` checks `data.module in [...]` and `ownerId == request.auth.uid` | Validated by `@firebase/eslint-plugin-security-rules` and deployed via `DeployRules` (**Handled Safely**) |

#### Conclusion
**Fix Verified** - All 9 modules validate end-to-end without coercion or rule rejections, verified by unit tests in `src/sim/sim.test.ts`, ESLint rules check, and live rule deployment.

### CSV & Google Sheets Formula Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Spreadsheet Formula Injection |
| Impact | Medium |
| Affected File | `src/sim/storage.ts:36`, `src/services/googleSheets.ts:36` |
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
