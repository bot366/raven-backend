# Chunk API Contracts

**Base:** /api/v1

## POST /transfers/{id}/chunks/{index}/attempts
Authenticated sender requests an attempt. Require Idempotency-Key. Validate owner, transfer state, expiry, chunk index, declared size, concurrency and quota. Create a fresh attempt ID and unique temporary R2 key. Return restricted short-lived upload URL and required headers.

## POST /transfers/{id}/chunks/{index}/complete
Accept attempt ID, expected ciphertext size and SHA-256. Verify actual stored object independently. ETag/client claims alone are insufficient. Promote to a server-controlled accepted object key, verify promoted object, then atomically mark logical chunk verified. Duplicate completion returns committed result.

## GET /transfers/{id}/chunks
Return logical chunk states and resumability information to authorized parties. Do not expose temporary object keys or credentials.

## GET /transfers/{id}/chunks/{index}/status
Return verified state and safe attempt status for resume.

## POST /transfers/{id}/chunks/{index}/download
Authorize only verified accepted chunks; issue short-lived read URL. Check recipient, expiry, revocation and transfer state at each authorization.

## Concurrency and failure
Multiple attempts may race; one accepted object wins. Late or duplicate attempts cannot overwrite accepted data. All operations are idempotent where retries occur. Orphan objects are cleaned asynchronously. R2 promotion/checksum semantics must be validated before production.
