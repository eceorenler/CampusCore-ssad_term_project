# Spec v1.4 – backend implementation status

Iteration 3 (2–5 December 2026). Tests: `tests/test_spec_v14.py`.

## Implemented

| v1.4 change | Behaviour now | Code |
| --- | --- | --- |
| ADMIN cancellation | `POST /reservations/{id}/cancel` by ADMIN -> 403 `FORBIDDEN`; non-owner STUDENT/STAFF -> 404 `NOT_FOUND` | `reservations/router.py` |
| Unknown JSON fields | Every request body rejects unknown fields -> 422 `VALIDATION_ERROR` | all `schemas.py` (`extra="forbid"`) |
| Generic QR error | Unknown and wrong-resource QR return the identical 400 `INVALID_QR` body | `check_ins/service.py` |
| Inactive resource availability | 404 `NOT_FOUND` for STUDENT/STAFF; ADMIN gets `available=false`, `reason=RESOURCE_INACTIVE` | `resources/service.py` |
| Role before CSRF | Wrong role + missing CSRF -> 403 `FORBIDDEN` (not `CSRF_FAILED`) on role-restricted write routes | `reservations/router.py`, `check_ins/router.py` (admin routes already checked role first) |
| API docs in production | `ENVIRONMENT=production` disables Swagger and the OpenAPI schema; ReDoc is always off | `main.py` |
| Promotion to ADMIN | Future CONFIRMED reservations become CANCELLED (`cancellation_reason=ROLE_CHANGE`) and sessions are revoked, in one transaction; already-started reservations stay unchanged | `admin/service.py` |
| Two-step QR check-in | `POST /check-ins/preview` checks everything and returns the holder name + a 2-minute confirmation token, changing nothing; `POST /check-ins/verify` now requires that token (same STAFF, same session, same reservation) and re-checks everything under a row lock. New errors: 400 `INVALID_CONFIRMATION`, 409 `PREVIEW_EXPIRED` | `check_ins/` (separate pull request) |
| API in Docker | `docker compose up -d --build` starts the database and the API (for machines where Windows blocks local Python) | `Dockerfile`, `docker-compose.yml` |

## Team decisions (1 December 2026)

- **Already-started reservations at promotion to ADMIN** stay unchanged (decided by the System Architect).
- **Two-step QR check-in**: binding and expiry approved by the System Architect, see `qr-preview-proposal.md`.

## Not changed (open in spec v1.4 section 12.4)

- **Aggregate IP login throttling**: threshold not agreed yet; the per IP/email limit (5 failures / 15 min) stays.
- **Retention policy (12.3)**: "before real use"; no schema change for the local demo.
