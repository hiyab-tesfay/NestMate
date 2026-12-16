# Security scanning

NestMate has two npm projects: the repository root and `server/`. Check both,
including development dependencies.

## GitHub configuration

Verified on December 16, 2026 for `hiyab-tesfay/NestMate`:

- Dependabot alerts and automatic security updates are enabled.
- CodeQL default setup is enabled for JavaScript/TypeScript with weekly scans.
- Secret scanning and push protection are enabled.

Keep CodeQL default setup enabled; this project does not need a second CodeQL
workflow. Review findings in the repository's **Security** tab. The
`.github/dependabot.yml` file schedules weekly version updates for both npm
projects and GitHub Actions. Security updates also depend on the repository
settings above; the YAML file alone does not enable those settings.

The **Security checks** workflow audits both lockfiles on pushes to `main`, pull
requests, a weekly schedule, and manual runs. It fails on any reported severity.
It also runs the frontend tests, API authorization/rate-limit tests, and production
build. API tests stub PostgreSQL and the AI provider; they need no credentials.

## Snyk status

Snyk CI setup was skipped at the owner's request. An authenticated dependency
scan reported two additional medium-severity advisories in `picomatch` and
`pg-protocol`, with no fixed releases listed by Snyk. These are tracked in the
scan report. Snyk Code was unavailable for the authenticated organization.
No Snyk workflow or repository secret was added.

## Local checks

```sh
npm ci
npm ci --prefix server
npm run audit:dependencies
npm test
npm test --prefix server
npm run build
```

The API permits 120 requests per IP per minute before parsing JSON or querying
sessions. Login and registration retain their stricter ten-attempt limit per
fifteen minutes. These limits use process memory. A deployment with multiple
server processes needs a shared rate-limit store, and a reverse proxy needs
careful Express `trust proxy` configuration.

## Findings and remediation

See [the December 16, 2026 scan report](docs/security-scan-2026-12-16.md) for the
baseline, dependency changes, verification, and limits. Passing scans only
describe the tools' findings at the time of the run.
