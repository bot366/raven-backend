# Raven Works Documentation

This directory contains the approved V1 architecture and implementation contracts.

## Architecture
- [System design](DESIGN.md) — canonical architecture and product invariants.
- [Database architecture](DATABASE.md) — 19-table schema and transaction rules.
- [Encryption and key management](ENCRYPTION.md) — approved primitives and protocol requirements.
- [Chunk protocol](CHUNK_PROTOCOL.md) — resumable uploads, verification and R2 promotion.
- [Expiration and cleanup](EXPIRATION_AND_CLEANUP.md) — retention, revocation and storage release.
- [API specification](API_SPECIFICATION.md) — API surface and cross-cutting requirements.
- [Implementation roadmap](IMPLEMENTATION_ROADMAP.md) — staged build sequence and approval gates.

## API contracts
- [Authentication](contracts/AUTH_API_CONTRACTS.md)
- [Key management](contracts/KEY_MANAGEMENT_API.md)
- [Transfers](contracts/TRANSFER_API_CONTRACTS.md)
- [Chunks](contracts/CHUNK_API_CONTRACTS.md)
- [Guest access](contracts/GUEST_API_CONTRACTS.md)
- [Notifications](contracts/NOTIFICATION_API_CONTRACTS.md)
- [Storage and quota](contracts/STORAGE_API_CONTRACTS.md)
- [Administration](contracts/ADMIN_API_CONTRACTS.md)

## Status
Architecture decisions have been approved. These documents are the consolidated Stage 0 draft, not evidence that the implementation exists or has passed production security review. R2 provider behavior, the complete cryptographic wire protocol, migrations and all implementation stages require tests and review. Production services and the default branch have not been changed by this documentation branch.
