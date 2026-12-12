# Security Summary

**Reviewed Files**: 31
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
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
| API Keys & Admin Passcode | `.env.example`, `src/server/adminSecurity.ts` | Private secrets (`ADMIN_ACCESS_CODE`, `ADMIN_SESSION_SECRET`, `GEMINI_API_KEY`) stay strictly on the server via `process.env` and are never exposed to the browser. |
| Session & Token Storage | `src/hooks/useAdminControl.ts`, `src/firebase.ts` | HMAC-signed admin Bearer tokens (with `jti` revocation) and Google Workspace OAuth tokens are kept exclusively in React/module memory. |
| Firestore Access Control | `firestore.rules`, `src/services/experimentValidation.ts` | Default-deny rules restrict `/experiments/{id}` and `/admins/{uid}` to verified authenticated owners or designated admins, validated with `@firebase/eslint-plugin-security-rules` and deployed. |
| Google Sheets ID Validation | `src/services/googleSheets.ts` | Spreadsheet IDs are validated against `^[a-zA-Z0-9_\-]{1,128}$` before constructing Google Sheets API URLs. |
| Upstream Transitive Packages | `package.json`, `bun.lock` | `bun audit` flagged 4 transitive advisories inside unused Firebase legacy compat sub-packages (`@firebase/firestore-compat`, `@firebase/database-compat`); the app imports only modular `firebase/auth` and `firebase/firestore` client SDKs, so those compat code paths are not bundled. |

## PoC Verification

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
