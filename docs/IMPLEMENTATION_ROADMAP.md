# Raven Works — Implementation Roadmap

**Version:** 1.0  
**Status:** Approved sequence; stage gates required

## Stage 1 — Project foundation and authentication
1a. Invite-only registration, email verification, login/logout, secure sessions, rate limits, admin bootstrap, plans table and users.plan_id, auth_tokens. Evaluate platform-native auth capabilities before custom auth. Test email flows using provider preview/test inbox until a verified sending domain exists. Stop for review after 1a.

1b. Browser keypair, Argon2id password wrapper, recovery phrase, key versioning, fingerprints, public-key registration and crypto tests. Requires a separate explicit approval after 1a review.

## Stage 2 — Database foundation
Create reviewed migrations for the 19-table schema, constraints, indexes, seed/configuration strategy and transaction tests. Use a disposable test database; no production migration.

## Stage 3 — Cryptographic protocol
Complete protocol specification, vetted library selection, test vectors, browser compatibility and independent review. Do not accept unreviewed cryptographic code as production-ready.

## Stage 4 — R2 integration
Private R2 bucket configuration, restricted credentials, CORS, presigned URLs, temporary attempt objects, verification, server-controlled promotion and orphan cleanup. Validate R2 semantics with integration tests.

## Stage 5 — Resumable upload engine
Implement logical chunks, upload attempts, client checkpoints, retries, idempotency, quota reservation and recovery after browser/network restart.

## Stage 6 — Download engine
Implement verified-chunk authorization, resumable downloads, integrity checks, browser decryption and file reconstruction.

## Stage 7 — Live transfer
Publish verified-chunk availability over WebSockets; keep REST authoritative; test sender/recipient reconnects and races.

## Stage 8 — Registered recipients
Recipient lookup, key fingerprint verification, envelopes, transfer acceptance and historical key-version support.

## Stage 9 — Guest delivery
Fragment-based access credential handling, short-lived transfer-scoped guest sessions, separate decryption secret, revocation and expiry.

## Stage 10 — Notifications and lifecycle
In-app/email notifications, expiry reminders, durable cleanup jobs, deletion retries, storage release and reconciliation.

## Stage 11 — Product interface and administration
Dashboard, transfer history, settings, usage display, plan management and role-limited admin tools.

## Stage 12 — Verification and release readiness
Security tests, abuse/rate-limit tests, crypto review, R2 integration tests, flaky-network/browser-restart tests, quota and cleanup tests, observability, deployment runbooks and staged release.

## Stage gates
Each stage has deliverables, automated tests, manual acceptance criteria and a review checkpoint. Do not deploy, alter production databases/storage, change Render settings, or merge to main without explicit approval. Stage 1b requires separate approval after Stage 1a.
