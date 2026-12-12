# Authentication API Contracts

**Base:** /api/v1  
**Status:** Stage 0 contract

## POST /auth/register
Invite-only signup. Accept invite token, email, password and required profile fields. Validate invite, normalize email, enforce password policy and rate limits, create an unverified account and issue a single-use verification token. Never reveal whether an arbitrary email is registered. Do not create encryption keys in Stage 1a.

## POST /auth/verify-email
Accept one-time verification token. Hash and compare server-side; atomically consume once; reject expired, consumed or wrong-purpose tokens. Mark email verified.

## POST /auth/resend-verification
Accept email. Return generic success regardless of account existence/eligibility. Rate-limit and invalidate or safely supersede prior tokens.

## POST /auth/login
Accept email and password. Use Argon2id password verification, generic failure responses and rate limiting. On success rotate session identifier and issue opaque session cookie with Secure, HttpOnly and appropriate SameSite attributes.

## POST /auth/logout and /auth/logout-all
Revoke current session or all user sessions server-side and clear cookie. Must be idempotent.

## GET /auth/me
Return safe account/session information only; never return password hashes, token hashes, private keys or secrets.

## Password reset
Use auth_tokens purpose=password_reset, single-use and short-lived. Reset account authentication only; it must not recover or alter E2EE keys. Revoke sessions according to policy.

## Session and CSRF rules
Store only a hash of the opaque session token. Rotate after authentication and privilege changes. Apply Origin/CSRF protections to cookie-authenticated state changes. Never put session tokens in localStorage. Provide configurable idle and absolute expiry, current-device logout and all-device logout.

## Stage 1a scope
Invite-only registration, email verification, login/logout, secure sessions, rate limits, admin bootstrap and plan linkage. Browser keypair and encryption unlock belong to Stage 1b and require separate approval.
