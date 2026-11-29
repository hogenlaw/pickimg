# Release Readiness Check

Date: 2026-09-14  
Result: ready for static deployment in the tested environment; no known release-blocking issue remains.

## Changes made during the audit

- Repaired the browser compatibility test so the small-image case initializes its canvas correctly and the rest of the suite can run.
- Added explicit worker output metadata for `skipped` versus compressed results; UI status labels no longer depend on coincidental byte-size equality.
- Prevented an output object URL from being created when its row was removed before worker completion.
- Revoke source and output object URLs when rows are removed and when the app unmounts.
- Added descriptive retry labels and changed the document language to `zh-CN`.
- Added Prettier 3.6.2, `npm run format`, `npm run format:check`, and `npm run test:release`.
- Added Node.js `>=20.0.0` as the supported build environment and repository ignore rules for dependencies, build output, logs, and OS files.
- Upgraded Vite from 6.4.2 to 6.4.3 and refreshed vulnerable indirect dependencies.
- Added an automated browser UI-flow test and extended the Sites packaging test to require the favicon artifact.

## Verification results

| Area | Result |
| --- | --- |
| Prettier code-style check | Passed |
| Production Vite build | Passed with Vite 6.4.3 |
| Sites worker/static packaging tests | 4 passed, 0 failed |
| Browser compression suite | 29 checks passed in the in-app browser and Microsoft Edge |
| Browser UI-flow suite | 28 checks passed in the in-app browser and Microsoft Edge |
| Browser console in Edge test tabs | 0 warnings, 0 errors |
| npm dependency tree | Complete; optional platform packages reported normally |
| npm security audit, including dev dependencies | 0 vulnerabilities |
| Clean-install dry run from package lock | Passed |
| Production preview root | HTTP 200, `text/html` |
| Production favicon | HTTP 200, `image/png`, 9,456 bytes |
| Built HTML asset references | All referenced favicon, JavaScript, and CSS files exist |

## Browser scenarios covered

- Oversized JPEG, transparent PNG, and WebP compression.
- Actual output size not exceeding 1,000,000 bytes.
- Original format and aspect ratio retention.
- Transparent PNG alpha retention.
- Already-small image retained byte-for-byte and marked as skipped.
- Corrupt input, animated PNG, and animated WebP rejection.
- Independent queue completion when one item fails.
- Preview open/close, single download, Select All disable/enable, and batch ZIP download.
- Duplicate filenames renamed safely in the ZIP.
- ZIP contains completed items only and extracts with byte-identical entries.
- Retry submission, repeated failure isolation, failed-row removal, and clear-list return to the empty state.

## Remaining deployment notes

- The local npm configuration contains an obsolete `disturl` setting. npm 12 only prints a warning and all checks pass; this setting is outside the project and should be removed before a future npm major upgrade if the warning becomes an error.
- The application was fully exercised in Chromium-based browsers available on this machine. A final Firefox/Safari smoke test should be performed if those browsers are part of the launch support promise.
- Domain, HTTPS, CDN caching, and hosting rewrite behavior must be checked once the final hosting provider and public URL are selected.

## Repeatable release command

```powershell
npm run test:release
```
