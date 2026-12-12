# Raven Works — Chunk and Object Protocol

**Version:** 1.1  
**Status:** Consolidated Stage 0 draft

## 1. Defaults
- Chunk size: 8 MiB.
- Maximum file size: 500 MB.
- Maximum chunk count: 63.
- Ciphertext digest: SHA-256.
- One logical chunk per accepted R2 object.
- Direct browser-to-R2 upload/download using short-lived presigned URLs.

## 2. Logical chunks vs attempts
A logical chunk is identified by (transfer_id, chunk_index). It records expected ciphertext size/hash and, after acceptance, the server-controlled accepted object key. Every upload attempt has a fresh attempt ID and unique temporary R2 object key. A retry never reuses an earlier attempt's object key and never overwrites an accepted object.

## 3. Upload lifecycle
1. Authenticated sender requests an upload attempt for a permitted logical chunk.
2. Backend validates transfer ownership/state/expiry, quota reservation, expected index/size and concurrency limits.
3. Backend creates attempt metadata and a restricted, short-lived presigned upload URL for the unique temporary object.
4. Browser uploads ciphertext.
5. Browser submits completion with attempt ID and expected ciphertext digest/length.
6. Backend verifies object existence and actual stored ciphertext size and SHA-256 independently. Client metadata and ETag alone are insufficient.
7. Backend copies/promotes verified bytes to a unique accepted object key that no outstanding client PUT URL can modify.
8. Backend verifies accepted object integrity and atomically marks the logical chunk verified.
9. Temporary attempt object is deleted asynchronously; retries are idempotent.

## 4. Promotion safety
The accepted object key is server-controlled and never targeted by client-writable presigned URLs. Copy/promotion behavior and checksum semantics must be tested against Cloudflare R2. If reliable server-side copy/checksum behavior is unavailable, use a backend-controlled read/verify/write path. Do not mark a chunk verified until the accepted object is confirmed.

## 5. Resume and live delivery
The client queries authoritative chunk/attempt state after reconnect or browser restart. Previously verified chunks are not re-uploaded. Expired/failed attempts may be replaced with new attempts. Live recipients can request only verified accepted chunks. WebSocket events are hints; REST state controls availability.

## 6. Download
Backend authorizes the recipient and issues a short-lived read URL only for a verified accepted chunk. Browser downloads ciphertext, verifies SHA-256, decrypts locally and validates AES-GCM authentication before reconstruction. Download checkpoints are persisted locally without storing plaintext keys.

## 7. Idempotency and race handling
Attempt creation and completion accept idempotency keys. Duplicate completion returns the committed result. Concurrent attempts may exist, but only one accepted object wins for a logical chunk. Late completions cannot replace an accepted chunk. Cancellation, expiry or revocation prevents new authorizations and invalidates unaccepted attempts.

## 8. Failure cases
Handle interrupted PUT, expired URL, missing object, wrong size/hash, R2 timeout, duplicate completion, concurrent attempts, copy failure, DB failure after copy, cleanup failure, sender cancellation, expiry and recipient revocation. Orphan temporary or accepted objects are reconciled and cleaned without falsely releasing committed quota.

## 9. Verification gate
Test 8 MiB and final partial chunks, maximum chunk count, low-memory browsers, poor networks, browser restart, duplicate/reordered requests, malicious size/hash metadata, stale URLs, concurrent attempts, R2 outages and cleanup retries. R2-specific semantics must be verified before production.
