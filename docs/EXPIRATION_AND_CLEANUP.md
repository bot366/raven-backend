# Raven Works — Expiration and Cleanup

**Version:** 1.2  
**Status:** Approved policy

## 1. Approved V1 timers
- Completed transfer retention: 24 hours from successful verification/finalization of all required chunks.
- Incomplete upload inactivity timeout: 24 hours.
- Maximum active-download grace after transfer expiry: 10 minutes.
- Presigned URL target lifetime: approximately 5 minutes.
- Reconciliation interval: every 6 hours, with extra runs after major cleanup failures or suspicious discrepancies.
- Expiration reminders: 12 hours and 1 hour before expiry, where notification delivery is available.

## 2. Expiration semantics
At expiry, stop issuing new download authorizations. Previously issued presigned read URLs may remain usable until their short expiry, but access must not exceed the approved 10-minute grace window. Do not extend transfer expiry because a download began. Successful download does not delete the stored transfer; recipients may redownload until expiry.

## 3. Cancellation and guest revocation
Sender cancellation revokes new access immediately and queues deletion. Guest revocation immediately blocks new guest sessions and authorizations. Previously issued presigned URLs may remain usable until they expire (target five minutes); this limitation must be explained in product behavior.

## 4. Cleanup workflow
1. Mark transfer expired/cancelled and deny new access.
2. Wait only within the bounded authorization grace.
3. Queue object deletion jobs.
4. Delete accepted chunk objects and temporary attempt objects.
5. Retry transient failures with bounded exponential backoff.
6. Confirm R2 deletion.
7. Release committed storage through an idempotent ledger event.
8. Remove guest credentials, usable access material and sensitive recipient contact details according to retention policy.
9. Retain only non-secret transfer history metadata.

## 5. Incomplete uploads and orphans
Expire inactive incomplete transfers after 24 hours. Remove unaccepted temporary attempt objects. R2 lifecycle rules are a secondary safety net for orphaned temporary objects and incomplete multipart uploads, not the primary per-transfer expiry system. Reconciliation must distinguish temporary/unaccepted bytes from accepted committed storage.

## 6. Durable jobs and accounting
Cleanup jobs are persistent, retryable and idempotent. A failed deletion must not release committed usage. A repeated successful deletion must not double-release storage. Record failures and final outcomes for support/audit.

## 7. What cannot be revoked
Raven cannot remotely delete a recipient's already downloaded copy. Revocation prevents future server-authorized access; it does not retract data already delivered.
