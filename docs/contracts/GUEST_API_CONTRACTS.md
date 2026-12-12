# Guest API Contracts

**Base:** /api/v1

## Link format
Guest link contains transfer ID and a random high-entropy access credential in the URL fragment. The fragment is not sent in ordinary HTTP requests or referrers. Client extracts the credential and submits it to POST /guest/access. Never put the decryption secret in the URL or send it to the server.

## POST /guest/access
Accept transfer ID and access credential. Compare against stored credential hash using safe verification. Check transfer and guest expiry/revocation. On success issue a short-lived transfer-scoped guest session using a secure cookie or an explicitly reviewed equivalent. Do not return a reusable global credential.

## GET /guest/transfers/{transferId}
Return minimum transfer metadata and encrypted key envelope after validating the guest session and current revocation/expiry state.

## POST /guest/transfers/{transferId}/chunks/{index}/download
Authorize only verified accepted chunks. Recheck guest session scope, revocation, transfer expiry and chunk state. Issue short-lived read URL.

## POST /transfers/{transferId}/guest/revoke
Authenticated sender revokes guest immediately for new authorizations and enqueues cleanup as appropriate. Previously issued presigned URLs may remain usable until their short expiry (target five minutes).

## Separation of secrets
Access credential authorizes download access. Decryption secret is separately shared and never stored or transmitted to backend. Store only access credential hash. Guest session is short-lived, transfer-scoped and revocable.
