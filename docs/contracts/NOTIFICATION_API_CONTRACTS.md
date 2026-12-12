# Notification API Contracts

**Base:** /api/v1

## Endpoints
- GET /notifications — paginated current-user notifications.
- GET /notifications/unread-count — unread count.
- PATCH /notifications/{notificationId}/read — mark one read.
- POST /notifications/read-all — mark all read.
- GET /notifications/preferences — current preferences.
- PATCH /notifications/preferences — update permitted preferences.

## Events
Upload complete, new transfer, download complete, guest access ready, expiry reminders at 12h and 1h, revocation, expiry, storage warnings and security events.

## Delivery
In-app, email and WebSocket. Resend is the initial email provider behind a provider-independent service. Email sending requires verified sending domain for real delivery; use provider test facilities during development. Email failures never block transfer operations. Deliveries are asynchronous, idempotent and retried with bounded exponential backoff.

## Preferences
Non-critical notifications may be disabled. Critical security notifications cannot be silently disabled. Guest expiry reminders are enabled by default where an email is available. Keep notifications and notification_deliveries separate.
