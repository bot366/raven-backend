# Key Management API Contracts

**Base:** /api/v1  
**Status:** Stage 0 contract; implementation is Stage 1b or later

## POST /keys/register
Register public key material, algorithm suite, key version and fingerprint. Validate canonical encoding, algorithm allowlist and version transition. Never accept private keys.

## GET /keys/me
Return the caller's public key identity, current key version and safe wrapper metadata. Do not return decrypted key material.

## GET /keys/users/{userId}
Return recipient public key versions and fingerprint information needed for sender-side TOFU verification. Enforce account visibility and transfer eligibility.

## POST /keys/wrappers and GET /keys/wrappers
Create/list encrypted private-key wrappers. Server treats wrapper contents as opaque ciphertext and validates format/version/size only. Password and recovery secrets never reach server.

## POST /keys/trusted and GET /keys/trusted
Store/list sender-accepted recipient fingerprints and key versions. Acceptance must be explicit and auditable.

## DELETE /keys/trusted/{userId}
Remove a trust pin; require authenticated ownership and safe confirmation semantics.

## POST /keys/rotation and GET /keys/history
Register a new key version while preserving historical key records/envelopes needed for existing transfers. New transfers use current key. Rotation must not silently invalidate historical transfers.

## Security
Keep Ed25519 signing and X25519 key-agreement keys separate. Do not silently convert keys. Reject unexpected key changes and malformed envelopes. Exact crypto payload schemas are gated on completion and review of ENCRYPTION.md.
