# Raven Works — API Specification

**Version:** 1.3  
**Base path:** /api/v1  
**Status:** Consolidated Stage 0 draft

## 1. General rules
- JSON APIs over HTTPS.
- Server-side authorization for every protected operation.
- REST/database state is authoritative; WebSockets are advisory.
- Validate request schemas, ownership, transfer state, expiry and recipient scope.
- Use consistent error envelopes and non-enumerating responses for authentication-sensitive flows.
- State-changing requests must be idempotent where retries can occur.
- Never log passwords, raw session tokens, guest credentials, recovery phrases, private keys, file keys or presigned URLs.
- Pagination and bounded response sizes are required for list endpoints.

## 2. Authentication and users
- POST /auth/register
- POST /auth/verify-email
- POST /auth/resend-verification
- POST /auth/login
- POST /auth/logout
- POST /auth/logout-all
- POST /auth/password/forgot
- POST /auth/password/reset
- GET /auth/me
- GET/PATCH /users/me
- GET /users/lookup

Registration is invite-only. Email verification and password reset use hashed, single-use, purpose-bound auth_tokens. Password reset restores account access only; it does not recover E2EE keys.

## 3. Key management
- POST /keys/register
- GET /keys/me
- GET /keys/users/{userId}
- POST/GET /keys/wrappers
- POST/GET /keys/trusted
- DELETE /keys/trusted/{userId}
- POST /keys/rotation
- GET /keys/history

Public-key retrieval must include key version and fingerprint. Wrapper payloads are opaque ciphertext with strict size/version validation.

## 4. Transfers
- POST /transfers
- GET /transfers
- GET /transfers/{id}
- GET /transfers/{id}/status
- GET /transfers/{id}/progress
- POST /transfers/{id}/complete
- POST /transfers/{id}/cancel
- POST /transfers/{id}/recipients/accept
- GET /transfers/{id}/recipients

V1 permits one recipient. Transfer creation validates recipient/trust policy and reserves quota atomically. Expiry begins only after all chunks are verified and transfer is finalized.

## 5. Chunk operations
- POST /transfers/{id}/chunks/{index}/attempts
- POST /transfers/{id}/chunks/{index}/complete
- GET /transfers/{id}/chunks
- GET /transfers/{id}/chunks/{index}/status
- POST /transfers/{id}/chunks/{index}/download

Upload-attempt creation returns a short-lived URL for a unique temporary object. Completion triggers independent verification and server-controlled promotion. Download authorization is available only for verified accepted chunks.

## 6. Guest operations
- POST /guest/access
- GET /guest/transfers/{transferId}
- POST /guest/transfers/{transferId}/chunks/{index}/download
- POST /transfers/{transferId}/guest/revoke

Guest access credential is supplied from the URL fragment by the client and exchanged for a short-lived transfer-scoped guest session. The decryption secret is separate and never sent to the server. Check revocation/expiry for each authorization.

## 7. Notifications
- GET /notifications
- GET /notifications/unread-count
- PATCH /notifications/{notificationId}/read
- POST /notifications/read-all
- GET/PATCH /notifications/preferences

## 8. Storage
- GET /storage/usage
- GET /storage/usage/history
- GET /storage/quota

Reservations are atomic; actual usage is based on encrypted bytes; release follows confirmed deletion.

## 9. Administration
Base path /api/v1/admin:
- GET /dashboard
- GET /users and GET /users/{userId}
- POST /invites
- GET /invites
- POST /invites/{tokenId}/revoke
- POST /users/{userId}/suspend
- POST /users/{userId}/reactivate
- GET /transfers and GET /transfers/{transferId}
- GET /storage
- GET /storage/reconciliation
- GET /cleanup/jobs and GET /cleanup/jobs/{jobId}
- POST /cleanup/jobs/{jobId}/retry
- GET /jobs and GET /jobs/{jobId}
- POST /jobs/{jobId}/retry
- GET/PATCH /plans
- GET /audit-logs
- GET /health

Super Administrator and Support Administrator permissions are enforced server-side. Administrative APIs never expose plaintext or bypass E2EE.

## 10. Cross-cutting requirements
Rate limit registration, login, token issuance/consumption, key operations, guest access and presign endpoints. Validate idempotency keys. Use generic authentication responses where enumeration is possible. Return no new authorization after expiry/revocation. Detailed request/response schemas live in the focused API contract documents.
