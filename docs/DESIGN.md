# Raven Works — System Design

**Version:** 1.2  
**Status:** Consolidated Stage 0 draft  
**Canonical architecture:** V1 store-and-forward, browser-side E2EE

## 1. Product
Raven Works is a web application for transferring large files globally over unreliable networks. A sender uploads encrypted content to cloud object storage; a recipient can download later without the sender online. If both are online, the recipient may download verified chunks while upload continues.

## 2. Non-negotiable requirements
- Resumable uploads and downloads, including after browser/network interruption.
- Asynchronous delivery; sender and recipient need not be online together.
- Live delivery from verified chunks while upload continues.
- Browser-side encryption and decryption; backend and object storage never receive plaintext or usable decryption secrets.
- Registered and guest recipients.
- Reliable quota accounting, expiry, revocation, cleanup and auditability.

## 3. Approved V1 stack
- Frontend: React + TypeScript.
- Backend: Node.js + Fastify.
- Database: PostgreSQL.
- Object storage: Cloudflare R2 Standard.
- Authentication: server-managed sessions using secure cookies.
- Live updates: WebSockets; REST/database state remains authoritative.
- Browser checkpoints: IndexedDB, with OPFS where supported.
- Email: Resend behind a provider-independent notification service.
- Cryptography: maintained browser-compatible libraries; no custom algorithms.

## 4. System boundaries
The browser selects files, encrypts content, manages local checkpoints, decrypts downloads and handles key unlock. The backend authenticates users, authorizes operations, coordinates transfer state, verifies stored ciphertext, manages metadata/quota, issues short-lived storage authorizations and runs background jobs. R2 stores encrypted temporary and accepted chunk objects. PostgreSQL stores metadata, state, permissions, token hashes, object references and usage ledger events.

## 5. Transfer model
All transfer modes use one chunk engine: registered-user transfers, guest transfers, asynchronous transfers, resumable transfers and live transfers. Initial target chunk size is 8 MiB. Maximum file size is 500 MB (up to 63 chunks). Limits remain configurable by plan/configuration.

Transfer lifecycle:
1. Create transfer and recipient authorization.
2. Atomically reserve quota.
3. Browser encrypts the file and prepares chunk metadata.
4. Browser uploads each ciphertext chunk to a unique temporary R2 attempt object using a short-lived restricted presigned URL.
5. Backend independently verifies stored ciphertext length and SHA-256.
6. Backend promotes verified data to a server-controlled accepted object key.
7. Only accepted verified chunks become downloadable.
8. Recipient downloads and decrypts in the browser.
9. Transfer remains available until expiry or revocation.
10. Cleanup removes objects and releases storage only after deletion is confirmed.

## 6. R2 architecture
Use a private R2 bucket, backend-only credentials, strict application-origin CORS and approximately five-minute presigned URLs. Use unique object keys per upload attempt. Never treat ETag as SHA-256. Verify actual stored ciphertext using a reliable provider checksum or backend readback. A temporary upload URL must never target an accepted object key. Promotion/copy semantics, checksum behavior and consistency must be validated against current R2 behavior before production. Lifecycle rules are a safety net, not the primary expiry mechanism.

## 7. Encryption direction
Approved primitives: AES-256-GCM for authenticated encryption; X25519 for key agreement; HKDF-SHA-256 for key derivation; Argon2id for password-derived protection; SHA-256 for hashing; Ed25519 for signatures; browser CSPRNG for randomness. Private keys are generated in the browser and stored server-side only as encrypted wrappers. Login and encryption unlock are separate. No escrow or administrator recovery.

Each transfer uses a random file key. Chunk key derivation, nonce uniqueness, associated-data binding, envelope encoding, signature coverage, recovery derivation and Argon2id parameters must be specified in the dedicated encryption protocol and validated with test vectors and independent review before production. Keep signing and key-agreement keys separate; do not silently convert Ed25519 keys into X25519 keys.

## 8. Recipient and trust model
V1 supports one recipient per transfer. Registered recipients use versioned public keys and encrypted key envelopes. TOFU fingerprint verification requires explicit first acceptance, persistent remembered fingerprints and a fresh warning/approval if a key changes. Guest access uses a random high-entropy access credential whose hash alone is stored server-side. The guest access credential and decryption secret are separate; the decryption secret never reaches the server. Guest sessions are short-lived, transfer-scoped and revocable.

## 9. Authentication and account recovery
Use Argon2id password hashes, verified email, one-time hashed auth tokens, secure HttpOnly/Secure/SameSite cookies, CSRF defenses appropriate to cookie auth, session rotation, rate limits, logout-current/all and server-side authorization. Account password reset does not recover encryption keys. Encryption recovery uses the user-held 12-word recovery phrase. Losing both encryption password and recovery phrase makes encrypted data unrecoverable.

## 10. Database and storage accounting
The approved schema contains 19 tables; see DATABASE.md. Quota reservations are atomic and ledger-backed. Count actual encrypted bytes stored, including encryption overhead. Allow multiple simultaneous reservations only within quota. Release committed storage only after R2 deletion is confirmed. Reconciliation runs every six hours and after significant cleanup failures; it must account for temporary/unaccepted objects and must not blindly overwrite the ledger from an inventory total.

## 11. Expiration and cleanup
- Completed-transfer retention: 24 hours after all chunks are verified.
- Incomplete-upload inactivity timeout: 24 hours.
- Maximum active-download grace: 10 minutes after expiry.
- Guest revocation: immediate for new authorizations.
- Presigned URLs already issued may remain usable until their short expiry.
- Physical deletion is asynchronous and retryable.
- Successful download does not delete the stored transfer.
- Transfer history retains non-secret metadata only after expiry.
See EXPIRATION_AND_CLEANUP.md.

## 12. Notifications and administration
Notifications cover upload completion, new transfers, download completion, expiry reminders (12h and 1h), revocation, expiry, quota and security events. Email failure never blocks transfer operations. Two admin roles: Super Administrator and Support Administrator. Admin actions are server-enforced and audited. Admins cannot bypass E2EE or recover private keys. Suspension blocks protected operations and new transfers but does not automatically delete existing transfers.

## 13. API
Base path: /api/v1. Contract groups cover auth/users, keys, transfers, chunks, guest access, notifications, storage and admin. REST is authoritative; WebSockets are advisory. State-changing endpoints must support idempotent retries where appropriate. See API_SPECIFICATION.md and the focused contract documents.

## 14. Reliability and security
Handle network loss, browser restart, duplicate requests, R2/database/worker outages, partial uploads, cleanup failures, WebSocket disconnects and email delivery failures. Jobs must be observable, retryable and idempotent. Validate inputs, enforce ownership and authorization, rate-limit sensitive operations, avoid secrets in logs/analytics, audit admin actions and test key-substitution/replay/tampering cases. Server-side plaintext malware scanning is not possible for E2EE content; document this limitation.

## 15. Configurable initial limits
500 MB maximum file; 8 MiB chunk; 24-hour completed retention; 24-hour incomplete-upload timeout; 2 GB active storage per user; one recipient; 10-minute active-download grace; approximately five-minute presigned URL. These are configurable plan defaults, not scattered hardcoded constants.

## 16. Stage 0 exit criteria
All architecture documents agree; database/API contracts are cross-checked; cryptographic protocol has a complete testable specification; R2 upload/verification/promotion behavior is validated; security/failure cases are documented; implementation stages and acceptance tests are defined; and the user explicitly approves Stage 0 closure. Architecture decisions are approved, but documentation consolidation and technical validation are not equivalent to implementation or production security approval.
