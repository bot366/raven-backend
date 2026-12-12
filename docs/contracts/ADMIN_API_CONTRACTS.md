# Administration API Contracts

**Base:** /api/v1/admin

## Roles
**Super Administrator:** manage users, invitations, plans and operational controls; view platform metrics, transfer metadata, storage, jobs and audit history.  
**Support Administrator:** limited account/transfer metadata and operational visibility; no destructive, invitation or plan-management authority unless explicitly granted.

## Invitation endpoints
- POST /invites — create a single-use, purpose-bound invite token, optionally restricted to an email and expiry; store only its hash and deliver the invite asynchronously.
- GET /invites — list safe invitation metadata (never raw tokens).
- POST /invites/{tokenId}/revoke — revoke an unused invite.

Invite issuance consumes the auth_tokens table with purpose=invite; no separate invitations table is added. Raw invite tokens are shown/sent only at issuance and never stored or logged.

## Endpoints
- GET /dashboard
- GET /users and GET /users/{userId}
- POST /users/{userId}/suspend
- POST /users/{userId}/reactivate
- GET /transfers and GET /transfers/{transferId}
- GET /storage and GET /storage/reconciliation
- GET /cleanup/jobs and GET /cleanup/jobs/{jobId}
- POST /cleanup/jobs/{jobId}/retry
- GET /jobs and GET /jobs/{jobId}
- POST /jobs/{jobId}/retry
- GET /plans and PATCH /plans/{planId}
- GET /audit-logs
- GET /health

## Bootstrap and rules
The first Super Administrator is bootstrapped once using an environment-provided email and one-time bootstrap secret. The email and secret must never be committed to source, seed files, public docs or logs. The user sets their own password through the browser. Disable bootstrap after successful use.

Enforce roles server-side on every route. Destructive actions require explicit confirmation and append-only audit entries. Account suspension blocks protected operations and new transfers but does not automatically delete existing transfers. Admins cannot bypass E2EE, access plaintext or recover private keys. Retry endpoints must be idempotent and rate-limited.
