# Raven Works — Encryption and Key Management

**Version:** 1.1  
**Status:** Approved cryptographic direction; protocol details require validation

## 1. Security boundary
File encryption and decryption occur in the browser. The API and R2 receive ciphertext and public/opaque metadata only. The server must not receive plaintext files, plaintext private keys, file keys or guest decryption secrets.

## 2. Approved primitives
- AES-256-GCM: authenticated file/chunk and wrapper encryption.
- X25519: key agreement.
- HKDF-SHA-256: context-separated key derivation.
- Argon2id: password-derived protection of private-key wrappers.
- SHA-256: ciphertext integrity digests.
- Ed25519: digital signatures.
- Browser cryptographically secure randomness.

Use established, maintained implementations. Keep signing and key-agreement keypairs separate. Do not convert Ed25519 keys to X25519 without a specifically vetted and documented construction.

## 3. Account keys
Generate keypairs in the browser. Register public keys and version metadata with the server. Store private keys only as authenticated encrypted wrappers. The user unlocks the wrapper locally after account login. The server cannot unlock wrappers and administrators have no escrow path.

## 4. Password change and recovery
Changing the account password is distinct from changing encryption identity. Re-wrap the same private key locally under the new password-derived key; verify the new wrapper before replacing the old one. A 12-word recovery phrase is generated using a defined mnemonic format and checksum, displayed once and verified by the user. A separate recovery wrapper allows local recovery without server escrow. Losing both encryption password and recovery phrase makes encrypted data unrecoverable. Account email/password reset does not recover encrypted content.

## 5. Transfer encryption direction
Each transfer receives a cryptographically random file key. Derive chunk-specific encryption keys using HKDF-SHA-256 with explicit transfer, chunk-index and protocol context separation, or document and justify an equivalent construction. AES-256-GCM authenticates each chunk. Associated data must bind at least protocol version, transfer ID, chunk index and relevant length/manifest values. Nonce uniqueness under each AES-GCM key is mandatory and must be guaranteed across retries and browser restarts.

The file key is encrypted for each authorized recipient using an X25519-based authenticated key-agreement/envelope construction, HKDF-SHA-256 and AES-256-GCM. Sender identity and envelope contents are authenticated with Ed25519 signatures. Exact serialization, ephemeral-key rules, KDF labels, signature coverage and replay protections must be specified before implementation.

## 6. Guest encryption
Guest access credential authorizes access only. The decryption secret is independent and shared separately. The server stores only a hash of the access credential and never receives the decryption secret. The encrypted file-key envelope is returned only after transfer-scoped guest authorization.

## 7. TOFU fingerprints
Display a recipient fingerprint before first send. Require explicit acceptance and remember the accepted public-key version/fingerprint. On key change, block silent substitution, warn the sender and require fresh approval; support out-of-band comparison.

## 8. Argon2id
Use Argon2id for human-password-derived wrapper protection. Select parameters by benchmarking supported low-end devices and defining memory/time limits. Do not lock production parameters before compatibility and denial-of-service testing. A high-entropy recovery phrase is not automatically treated as an ordinary human password; its derivation protocol must be separately specified.

## 9. Required protocol specification and tests
Before production, define:
- key hierarchy and key lifetimes;
- exact HKDF labels/context encoding;
- AES-GCM nonce allocation and retry safety;
- chunk and metadata associated data;
- X25519 envelope construction and ephemeral-key validation;
- Ed25519 signing, verification and key separation;
- recovery phrase entropy, mnemonic encoding, checksum and derivation;
- wrapper format and version migration;
- key rotation and historical transfer access;
- canonical serialization and strict validation;
- test vectors for valid, malformed, replayed and tampered inputs.

Independent cryptographic review is required before production. Approval of primitives is not approval of an unreviewed implementation.
