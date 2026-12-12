# Raven Works

Raven Works is a planned web application for secure, resumable large-file transfers over unreliable networks.

**V1 architecture:** browser-side end-to-end encryption, Cloudflare R2 Standard object storage, PostgreSQL metadata, resumable 8 MiB chunks, asynchronous delivery and optional live delivery from verified chunks.

## Current status

The approved architecture is documented in [docs/](docs/README.md). This branch is for Stage 0 documentation consolidation and the subsequent controlled V1 rebuild.

**Important:** The existing application code and deployment configuration predate the approved V1 architecture. They still contain legacy transfer/storage paths. Do not treat those paths as implementation of the approved Cloudflare R2 design. Do not deploy this branch or run production migrations as part of documentation work.

## Core requirements

- Sender and recipient do not need to be online simultaneously.
- Uploads and downloads resume after network interruption.
- Recipients may download verified chunks while upload continues.
- Files are encrypted and decrypted in the browser; server and object storage receive ciphertext only.
- Registered and guest recipients are supported.
- Quota accounting, expiry, revocation and cleanup are reliable and auditable.

## Technology direction

- Frontend: React + TypeScript
- Backend: Node.js + Fastify
- Database: PostgreSQL
- Object storage: Cloudflare R2 Standard
- Sessions: secure server-managed cookies
- Live status: WebSockets, with REST/database state authoritative

## Documentation

Start with [docs/DESIGN.md](docs/DESIGN.md), then review the [database](docs/DATABASE.md), [encryption](docs/ENCRYPTION.md), [chunk protocol](docs/CHUNK_PROTOCOL.md), [cleanup policy](docs/EXPIRATION_AND_CLEANUP.md), [API specification](docs/API_SPECIFICATION.md), and [implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md).

API details are in [docs/contracts/](docs/README.md#api-contracts).

## Development safety

- Never commit .env files, credentials, session cookies or user files.
- Do not change the default branch, production database, storage bucket or Render configuration without explicit approval.
- Use feature branches and pull requests.
- Stage migrations against a disposable test database first.
- The cryptographic protocol and R2 promotion behavior require independent technical validation before production.
