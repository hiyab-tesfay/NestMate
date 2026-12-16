# NestMate

NestMate is a React/Vite housing marketplace backed by Express and PostgreSQL. Members can publish listings with map coordinates, search by title or address, leave reviews, message other members live, and ask an AI assistant about listings they may access.

## Run locally

1. Create a PostgreSQL database named `nestmate` and run `psql -d nestmate -f server/sql/schema.sql`.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL` (or the `DB_*` fields supported by `server/db/index.js`). Set a Google Maps Static API key as `VITE_MAPS_API` to show the map. Set `OPENAI_API_KEY` to enable the assistant.
3. Run `npm ci` in the repository root and `npm ci` in `server`.
4. Run `npm run dev` from the repository root. Vite serves the UI at `http://localhost:5173` and proxies `/api` to Express on port 3001.
5. Register two accounts to exercise reviews and messaging. Create a listing using its latitude and longitude, then search or select its map pin.

The map and assistant need their own API keys. The marketplace APIs, reviews, and messages use PostgreSQL. There is no bundled sample data, so a new database starts empty.
`VITE_MAPS_API` is embedded in the browser bundle, so restrict that key to the Maps Static API and your allowed web origins. `OPENAI_API_KEY` stays on the server.

## Security design

- Auth uses scrypt password hashes and random session tokens. Only a SHA-256 hash of each session token is stored in PostgreSQL; the browser receives an HttpOnly, SameSite cookie.
- Listing creation derives `owner_id` from the session. Updates and deletes include `owner_id` in the SQL predicate, so guessing another listing ID does not grant write access. Private listings are returned only to their owner.
- Review authors and message senders come from the session. Message thread queries require the current user as one participant. Server Sent Events deliver new messages only to the two participants.
- The chat endpoint ignores browser supplied listing context. It queries visible listings for the authenticated user for each request, then supplies that result to the model as data. Model output has no authority to broaden the query.
- Auth routes allow ten requests per IP per fifteen minutes per server process. JSON bodies are limited to 32 KB; mutation origins are checked against `APP_ORIGIN` when the browser sends an Origin header.

## Verification

Run `npm test` in the root for rent input checks and in `server` for API authorization and rate-limit checks. Run `npm run build` in the root for a production frontend build. Run `npm run audit:dependencies` to audit both npm projects, including development dependencies. See [SECURITY.md](SECURITY.md) for GitHub scanning and scan limitations, and the [December 16, 2026 report](docs/security-scan-2026-12-16.md) for findings and fixes.

## OWASP Top 10:2025 self-audit (November 11, 2026)

This is a code and dependency review with focused API tests, not a penetration test. Categories follow the [OWASP Top 10:2025](https://top10.owasp.org/2025/0x00_2025-Introduction/).

| Category | Finding and action | Remaining limit |
| --- | --- | --- |
| A01 Broken Access Control | Listing write queries now include the session owner; private listing reads, review creation, message threads, and chat retrieval enforce user scope in SQL. API tests cover guessed listing IDs. | No deployment level access review. |
| A02 Security Misconfiguration | Removed permissive CORS, disabled `X-Powered-By`, limited JSON body size, checked mutation Origin. | Needs production HTTPS, headers such as CSP, and a production `APP_ORIGIN`. |
| A03 Software Supply Chain Failures | Removed unused `nodemon` and updated the server lockfile. December 16 follow-up: fixed 14 vulnerable frontend packages; both full npm audits report zero. Added recurring audit CI and Dependabot configuration; verified CodeQL default setup. | Two additional Snyk advisories have no listed fix; no build provenance. |
| A04 Cryptographic Failures | Added salted scrypt password hashes, random session tokens, database token hashes, and secure cookies in production. | TLS and secret management depend on deployment. |
| A05 Injection | Used parameterized SQL, React text rendering, bounded request strings, and separated untrusted listing text from AI system instructions. | The model can still produce inaccurate or manipulated prose; its output is never used for authorization. |
| A06 Insecure Design | Defined public versus private listing visibility and database ownership checks. | No anti-spam controls for messages or listing publication. |
| A07 Authentication Failures | Added 12 character minimum passwords and ten attempts per IP per 15 minutes on login and registration. | Limiter is in memory and there is no MFA or password reset. |
| A08 Software or Data Integrity Failures | The database binds reviews and messages to session users; one review per author per listing. | No signed deployment artifacts. |
| A09 Security Logging and Alerting Failures | Server errors are logged without returning stack traces to clients. | No structured audit trail, alerting, or incident pipeline. |
| A10 Mishandling of Exceptional Conditions | Added input checks, bounded payloads, generic API failures, and provider failure handling. | PostgreSQL and provider outage behavior needs deployment testing. |

This is a local prototype. The rate limiter and live event fanout use process memory, so a multi-instance deployment needs shared storage or a broker. The profile survey, favorites, and interest toggle are browser state; they are not persisted. The map requires coordinates entered with each listing. The project has no production deployment, payment flow, or external penetration test.
