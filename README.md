# RAVEN

RAVEN is a React + TypeScript file-sharing application backed by Fastify, Neon PostgreSQL, and Backblaze B2-compatible object storage.

## Architecture

- Frontend: Vite static site
- API: Fastify service
- Database: Neon PostgreSQL
- Authentication: Argon2id password hashes and opaque server-side sessions in Secure, HttpOnly cookies
- Transfers: single-request file uploads, account-to-account delivery, and public share links
- Profiles and dashboard: usernames, optional profile photos, sent/received files, shared-link management, and account settings

## Deploy the backend

- Root directory: repository root
- Build command: `npm install && npm run build`
- Start command: `npm start`

Environment variables:

- `DATABASE_URL`: Neon connection string
- `CORS_ORIGIN`: exact deployed frontend origin, without trailing slash
- `PUBLIC_BASE_URL`: backend public origin
- `MAX_FILE_SIZE_MB`: upload limit (default 100)
- `TRANSFER_EXPIRY_HOURS`: transfer lifetime (default 24)
- `STORAGE_DIR`: local fallback storage directory when B2 is not configured
- `B2_ENDPOINT`: Backblaze S3 endpoint
- `B2_REGION`: bucket region
- `B2_BUCKET_NAME`: private bucket name
- `B2_KEY_ID`: restricted Backblaze application key ID
- `B2_APPLICATION_KEY`: matching application key secret

## Database

Run `npm run db:migrate` when deploying a matching backend version. The migration creates or updates the users, sessions, transfers, and transfer-events schema. It does not delete existing records.

## Deploy the frontend

- Root directory: `frontend/raven-frontend`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment variables:
  - `VITE_API_URL`: backend public origin
  - `VITE_MAX_FILE_SIZE_MB=100`

## API routes

- `GET /health`
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET /auth/sessions`, `DELETE /auth/sessions/others`, `PUT /auth/password`
- `PUT /profile/display-name`, `PUT /profile/username`, `PUT /profile/avatar`, `GET /profile/avatar`
- `GET /users/lookup?identifier=...`
- `GET /transfers`, `GET /transfers/received`
- `POST /transfers`, `POST /transfers/:id/upload`
- `GET /transfers/:id`, `GET /transfers/:id/download`
- `POST /transfers/:id/expiry`, `POST /transfers/:id/revoke-link`
- `GET /share/:token`, `GET /share/:token/download`

## Storage and security notes

Files are uploaded to the backend and stored as private B2 objects when B2 is configured. The API streams downloads; the browser never receives B2 credentials. A local-filesystem fallback is available for development. Keep the B2 bucket private and never commit environment files, database credentials, API keys, or session cookies.

RAVEN currently uses ordinary server-side storage and transport security; files are not end-to-end encrypted. Use HTTPS for the frontend and API.
