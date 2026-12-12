# Raven Works — Database Architecture

**Version:** 1.2  
**Status:** Consolidated Stage 0 draft  
**Database:** PostgreSQL

## 1. Design rules
- Store metadata and ciphertext references, never plaintext file content or usable decryption secrets.
- Use UUID identifiers for externally addressable entities.
- Store timestamps in UTC as timestamptz.
- Enforce ownership and authorization in backend transactions; constraints are a second line of defense.
- Use transactions for quota reservation, transfer state transitions and idempotent completion.
- Keep usage records and administrative audit history append-only through normal application paths.

## 2. Approved tables (19)
1. users — account identity, verification, status, plan and notification preferences.
2. plans — configurable limits and feature entitlements.
3. user_keys — public key material, algorithm identifiers and key versions.
4. user_key_wrappers — encrypted private-key wrappers and version metadata.
5. trusted_keys — recipient fingerprint pins and acceptance state.
6. sessions — hashed opaque session identifiers, expiry and revocation metadata.
7. transfers — owner, state, size, recipient policy, expiry, reservation state and metadata.
8. recipients — registered or guest recipient identity, access state and revocation fields.
9. key_envelopes — encrypted transfer-key envelopes bound to transfer and participant/key version.
10. transfer_chunks — logical chunk index, expected ciphertext size/hash and accepted object key.
11. chunk_upload_attempts — unique temporary object key, attempt state, expected/verified size/hash and expiry.
12. notifications — in-app notification records.
13. notification_deliveries — provider delivery attempts, status and retry metadata.
14. usage_accounts — current quota and committed/reserved balances.
15. usage_records — append-only idempotent reservation/commit/release ledger.
16. cleanup_jobs — durable deletion and cleanup work.
17. admin_audit_logs — append-only administrative actions.
18. reconciliation_runs — storage/ledger reconciliation outcomes.
19. auth_tokens — hashed one-time email verification, password reset and other narrowly scoped auth tokens.

## 3. Key relationships
- users 1:N sessions, user_keys, user_key_wrappers, trusted_keys, transfers-as-sender, recipients-as-registered-user, notifications and usage_accounts (one account per user).
- transfers 1:N recipients, key_envelopes, transfer_chunks and chunk_upload_attempts (attempts may reference a logical chunk).
- transfer_chunks has unique (transfer_id, chunk_index).
- chunk_upload_attempts belongs to one transfer and chunk index; multiple attempts may exist for one logical chunk.
- usage_records references the user/account and optionally transfer/reservation.
- notification_deliveries belongs to a notification.
- auth_tokens belongs to a user and has a purpose, expiry and consumed state.

## 4. Important fields and invariants
### users
Include normalized unique email, password hash, email verification state, account status, plan_id and structured notification preferences. Do not store plaintext passwords or encryption recovery phrases.

### sessions
Store only a hash of a high-entropy opaque session token, plus user, created/last-seen/expiry/revocation timestamps and device metadata with privacy minimization. Never store raw session cookie values.

### auth_tokens
Store token_hash, user_id, purpose, expires_at, consumed_at, created_at and optional minimal issuance metadata. Tokens are generated with cryptographic randomness, delivered once, stored only as hashes, single-purpose, single-use and short-lived. Consume atomically; prevent reuse and cross-purpose use.

### transfers
Store owner, state, declared size, verified ciphertext size, chunk size/count, recipient count, created/completed/expiry timestamps, cancellation/revocation state, and quota reservation status/amount/expiry. V1 permits one recipient. Retention starts only when all required chunks are verified and the transfer is finalized.

### recipients
Use recipient_type = registered|guest. Guest fields include credential_hash, revoked_at, expires_at, optional email, and last_accessed_at. Never store the guest decryption secret. Guest session credentials must be scoped to one transfer.

### transfer_chunks and chunk_upload_attempts
A logical chunk is unique by (transfer_id, chunk_index). Every upload attempt has a unique ID and unique temporary R2 object key. Only one verified accepted object becomes the logical chunk. A failed or repeated attempt must not overwrite an accepted object.

### key_envelopes
Store encrypted envelopes only. Bind records to transfer, sender/recipient identities, key versions, protocol version and envelope purpose. Never store file keys or plaintext secrets.

### usage_accounts and usage_records
Track committed and reserved encrypted bytes. Count actual encrypted bytes stored in R2, including encryption overhead. Permit multiple simultaneous reservations only if the atomic total remains within quota. Each ledger operation has a unique idempotency key. Release committed usage only after confirmed object deletion. A reservation is associated with the transfer; no separate reservation table is required for V1.

## 5. Required constraints and indexes
- Unique normalized user email and username where applicable.
- Unique (transfer_id, chunk_index) on transfer_chunks.
- Unique accepted R2 object keys and unique temporary attempt object keys.
- Unique usage_records.idempotency_key.
- Unique auth_tokens.token_hash.
- Index auth_tokens(user_id, purpose, expires_at) and sessions(user_id, expires_at).
- Index transfers(owner_id, state, created_at), recipients(user_id), transfer_chunks(transfer_id), cleanup_jobs(status, run_after).
- CHECK non-negative sizes, chunk indices, quotas and timestamps.
- Enforce one recipient per transfer in V1 in transactional application logic and, where practical, schema constraints.
- Guest credentials stored as hashes only.
- No plaintext private keys or decryption secrets.
- Only verified chunks can be authorized for download.
- Expired transfers cannot receive new download authorization.
- Reservations cannot exceed quota.
- Deletion retries cannot double-release storage.
- Admin audit rows are not mutable through normal app operations.
- All timestamps are UTC.

## 6. Transaction and idempotency requirements
1. Transfer creation and quota reservation are atomic.
2. Chunk completion verifies attempt state and promotes only one accepted attempt.
3. Duplicate completion requests return the previously committed result.
4. Usage ledger writes use deterministic idempotency keys and transactionally update usage_accounts.
5. Cleanup releases committed usage only after R2 confirms deletion.
6. Guest revocation and expiry state changes commit before success is returned.
7. Auth token consumption is atomic and single-use.
8. Reconciliation records discrepancies and corrective ledger events; it does not rewrite history or blindly replace balances.

## 7. Reconciliation
Run every six hours, plus after major cleanup failures or suspicious discrepancies. Compare accepted objects, temporary attempts, reservations, ledger and database state. Distinguish temporary/unaccepted objects from committed user storage. Emit auditable discrepancy records and idempotent correction events.

## 8. Migration policy
Migrations are versioned, reviewed and forward-applied. Do not apply schema changes to production Neon during planning or feature-branch work. Stage migrations against a disposable/test database first. Production migrations require an explicit deployment checkpoint and backup/rollback plan.
