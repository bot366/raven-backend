# Administration API Contracts

**Base:** /api/v1/admin

## Roles
**Super Administrator:** manage users, plans and operational controls; view platform metrics, transfer metadata, storage, jobs and audit history.  
**Support Administrator:** limited account/transfer metadata and operational visibility; no destructive or plan-management authority unless explicitly granted.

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

## Rules
Enforce roles server-side on every route. Destructive actions require explicit confirmation and append-only audit entries. Account suspension blocks protected operations and new transfers but does not automatically delete existing transfers. Admins cannot bypass E2EE, access plaintext or recover private keys. Retry endpoints must be idempotent and rate-limited.
