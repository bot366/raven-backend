# Transfer API Contracts

**Base:** /api/v1

## POST /transfers
Authenticated sender creates a transfer for exactly one registered or guest recipient. Validate file metadata, declared size, recipient state/trust and plan limits. Atomically reserve quota and create transfer/recipient records. Return transfer ID, state and manifest requirements; never accept plaintext file content.

## GET /transfers and GET /transfers/{id}
Return paginated metadata only to authorized sender/recipient. Do not expose access credentials, decryption secrets, presigned URLs or private key material.

## GET /transfers/{id}/status and /progress
Return authoritative transfer state, verified chunk counts/bytes and recipient availability. Progress must distinguish uploaded, verified and downloadable bytes.

## POST /transfers/{id}/complete
Finalize only when all required chunks are independently verified and accepted. Idempotent. Start 24-hour retention only after successful finalization.

## POST /transfers/{id}/cancel
Sender-only. Revoke new access immediately, mark cancellation and enqueue cleanup. Repeated cancellation is safe.

## POST /transfers/{id}/recipients/accept and GET /transfers/{id}/recipients
Recipient acceptance and authorized recipient metadata. Enforce one-recipient V1 rule and TOFU requirements in client workflow.

## State rules
A transfer cannot be finalized with missing/unverified chunks. Expired, cancelled or revoked transfers cannot issue new download authorizations. WebSocket messages are hints; database state is authoritative.
