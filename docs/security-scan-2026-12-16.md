# Security scan and remediation — December 16, 2026

## Dependency results

`npm audit --json` was run against both committed dependency trees before changes
and against the updated lockfiles afterward, including development dependencies.

| Project | Before | After |
| --- | --- | --- |
| Frontend/root | 14 vulnerable packages: 2 critical, 9 high, 3 moderate | 0 |
| Server | 0 | 0 |

These are npm's vulnerable-package counts, not counts of independently exploitable
bugs. GitHub had additional alerts for the older server lockfile on `main`; the
local baseline already included an earlier authentication/security commit that
had updated the server dependencies. GitHub alerts cannot be called resolved
until the fixed lockfiles reach the default branch and GitHub reprocesses them.

| Flagged package | Previous version | Patched version/action |
| --- | --- | --- |
| baseline-browser-mapping | 2.10.42 | 2.11.44 |
| body-parser | 2.3.0 | 2.4.0 |
| browserslist | 4.28.5 | 4.29.6 |
| concurrently | 10.0.3 | 10.1.0 |
| nanoid | 3.3.15 | 3.3.20 |
| postcss | 8.5.16 | 8.5.35 |
| proxy-addr | 2.0.7 | 2.0.8 |
| qs | 6.15.3 | 6.17.2 |
| react-router | 7.13.0 | 7.18.7 |
| semver | 6.3.1 | 6.3.2 |
| shell-quote | 1.8.4 | 1.12.0 |
| source-map-js | 1.2.1 | 1.3.0 |
| tar | 7.5.19 | Removed by upgrading Tailwind packages to 4.3.5 |
| vite | 6.3.5 | 6.4.6 |

The critical findings concerned IP spoofing in `proxy-addr`
([GHSA-jqcg-44mw-7w3h](https://github.com/advisories/GHSA-jqcg-44mw-7w3h))
and command injection in `shell-quote`
([GHSA-pqg4-j6r4-53mv](https://github.com/advisories/GHSA-pqg4-j6r4-53mv)).
Other advisories covered denial of service, path traversal/file disclosure,
source-map processing, and React Router issues. Applicability depends on which
features are used; this review did not demonstrate exploitability in NestMate.

No forced major-version overrides were used. Both lockfiles were checked after
adding `express-rate-limit` to the server. The old pnpm Vite override was updated
to match the patched npm version.

## CodeQL findings

GitHub's default CodeQL scan had three open alerts:

| Rule | Finding | Change |
| --- | --- | --- |
| `js/missing-rate-limiting` (two alerts) | Listing request handlers performed database work without rate limits. | Apply `express-rate-limit` to `/api` before body parsing, session lookup, and route handlers; return 429 and a Retry-After header when exhausted. |
| `js/incomplete-sanitization` | Rent parsing removed only the first currency sign/comma. | Validate the complete currency format, remove all valid grouping commas, and reject malformed, nonpositive, fractional, or out-of-range rent before submission. |

The fixes are implemented locally. Confirmation that GitHub closes these alerts
requires its next CodeQL scan of the changes; they were not manually dismissed.

## Automation and verification

- Verified existing Dependabot alerts/security updates and CodeQL default setup.
- Added weekly Dependabot version updates for both npm projects and GitHub Actions.
- Added push, pull-request, weekly, and manual npm audits plus tests and build.
- Snyk dependency scanning found two additional medium advisories, listed below.
  Snyk Code was unavailable for the authenticated organization. Snyk CI was
  skipped at the owner's request; no Snyk secret or workflow was added.
- Passed two rent-parser tests and two API tests. The new API test verifies that
  exhausted clients cannot cause further session or listing database queries.
- Passed `npm run build` with Vite 6.4.6.
- Both final npm audits reported zero vulnerabilities.

## Evidence-based resume wording

“Added automated dependency audits and Dependabot update configuration; remediated
14 vulnerable packages, reducing npm audit findings from 14 to zero, and added
regression coverage for API rate limiting and currency input validation.”

CodeQL alert closure should only be added to this claim after a successful
GitHub rescan has been verified.

## Additional Snyk findings still open

- [SNYK-JS-PICOMATCH-23050693](https://security.snyk.io/vuln/SNYK-JS-PICOMATCH-23050693):
  medium, newline handling in globstar patterns. Snyk lists an upstream change
  that has not been released. Picomatch was updated from 4.0.5 to 4.0.7 within
  the existing constraints; this is not claimed as a fix.
- [SNYK-JS-PGPROTOCOL-23400642](https://security.snyk.io/vuln/SNYK-JS-PGPROTOCOL-23400642):
  medium, NUL bytes in PostgreSQL connection parameters. Snyk lists no fixed
  version. pg-protocol was updated from 1.15.0 to 1.16.1 within existing
  constraints; this is not claimed as a fix. NestMate reads connection parameters
  from server environment variables rather than request input.

These are separate from the 14 packages remediated according to npm audit.
No advisories were suppressed or manually dismissed. GitHub workflow files
passed actionlint 1.7.12. Default-branch alert closure requires merging the
`codex/security-scanning` branch and completing GitHub's subsequent scans.
