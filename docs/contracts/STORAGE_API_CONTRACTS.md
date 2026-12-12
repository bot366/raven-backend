# Storage and Quota API Contracts

**Base:** /api/v1

## Endpoints
- GET /storage/usage — current committed and reserved usage.
- GET /storage/usage/history — paginated ledger history.
- GET /storage/quota — effective plan limits and remaining capacity.

## Accounting rules
Count actual encrypted bytes stored in R2, including encryption overhead. Reserve quota atomically before accepting uploads. Multiple simultaneous reservations are allowed only within quota. Use append-only usage_records with unique idempotency keys. Commit actual verified stored bytes; release unused reservation safely. Release committed storage only after R2 deletion is confirmed.

## Reconciliation
Run every six hours and after major cleanup failures or suspicious discrepancies. Distinguish temporary/unaccepted attempt objects from accepted committed objects. Never blindly overwrite ledger totals from R2 inventory.

## Security
Only the owner can see their detailed usage. Admin views require role authorization and audit. API responses never reveal bucket credentials or internal secret object access.
