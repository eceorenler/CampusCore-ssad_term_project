# QR preview and confirmation – agreed design

Status: **approved by the System Architect (Orkun), 1 December 2026. Implemented** (`app/modules/check_ins/`,
tests in `tests/test_qr_preview.py`).
Spec v1.4 sections 5, 10 and 12.4.

## Flow

1. STAFF scans the QR -> `POST /api/v1/check-ins/preview` with `{"qr_token", "resource_id"}` (STAFF only, CSRF).
   The backend runs every check of today's verify (valid QR, same resource, not own reservation,
   CONFIRMED, inside start .. start + 15 min) and **changes nothing**.
   Response: `{"reservation_id", "holder_name", "resource_id", "start_time", "end_time", "confirmation_token", "expires_at"}`,
   sent with `Cache-Control: no-store`.
2. STAFF compares `holder_name` with the student's physical ID.
   - Match -> `POST /api/v1/check-ins/verify` with `{"qr_token", "resource_id", "confirmation_token"}`.
   - Mismatch or walk away -> nothing to undo; the reservation is unchanged.

## How the confirmation is bound to the preview

`confirmation_token` = HMAC-SHA256 (server-side secret) over
`reservation_id | staff user id | session id | expires_at`.

At confirmation the backend recomputes it and requires:

- same STAFF user **and** same login session as the preview,
- same reservation (the QR in the request must resolve to it),
- not expired,

then locks the reservation row and re-validates every rule before writing the check-in (atomic revalidation).
No new table or migration is needed.

## Expiry and reuse

- **Valid for 2 minutes** (enough to look at an ID card; short enough that an old preview cannot be reused later).
- **Single use in practice**: after a successful confirmation the reservation is CHECKED_IN, so a replayed
  confirmation fails with 409 `INVALID_STATUS`; the unique `check_ins.reservation_id` constraint guarantees at most one check-in.
- A preview does not hold or reserve anything, so the no-show job is unaffected.

## Errors

Same codes as today's verify, plus 409 `PREVIEW_EXPIRED` (confirmation after 2 minutes) and
400 `INVALID_CONFIRMATION` (token missing, tampered, other STAFF, other session or other reservation).

## For the frontend (staff check-in screen)

```
POST /api/v1/check-ins/preview      {"qr_token": "...", "resource_id": 3}
200 {"reservation_id": 101, "resource_id": 3, "holder_name": "Example Student",
     "start_time": "2026-12-03T10:00:00+03:00", "end_time": "2026-12-03T11:00:00+03:00",
     "confirmation_token": "101.1796200000.ab12...", "expires_at": "2026-12-03T10:07:00+03:00"}

POST /api/v1/check-ins/verify       {"qr_token": "...", "resource_id": 3, "confirmation_token": "101.1796200000.ab12..."}
200 {"reservation_id": 101, "status": "CHECKED_IN", "checked_in_at": "...", "holder_name": "Example Student"}
```

Both need the `X-CSRF-Token` header. Show `holder_name` with "Confirm" and "Cancel" buttons; "Cancel" needs
no API call. On `PREVIEW_EXPIRED` or `INVALID_CONFIRMATION`, ask the staff member to scan again.
