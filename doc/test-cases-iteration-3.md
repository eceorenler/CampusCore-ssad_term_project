# CampusCore – Iteration 3 Test Cases (final)

| | |
|---|---|
| **Project** | CampusCore – Campus Resource Reservation and QR Check-in System (SWE307) |
| **Scope** | Two-step QR check-in (PR #10 + #14), spec v1.4 changes (PR #9), resource name in reservations (PR #17 + #18), retest of Issues #11, #12, #15, API tests carried over from Iteration 2, final regression |
| **Tester** | Batuhan (QA / Test Engineer) |
| **Build under test** | `main` `80ff5d6` (PRs #9, #10, #14, #16, #17, #18 merged; 4 Dec 2026) |
| **Requirement sources** | Backend Technical Specification v1.4 Final (v1.5 Final of 4 Dec documents the same code and does not change any expected result); Security & Privacy Decision Report; `backend/docs/qr-preview-proposal.md`; Y2 v0.4, Y3 v0.3 |
| **Status** | Executed 4 Dec 2026, 22:10–23:15 (Study Room A/B closing time extended to 23:59 for the [D] tests and restored to 22:00 afterwards) |

## 1. How to run these tests

- `git pull` on `main`, then start backend and frontend as usual (no new packages or migrations since Iteration 2).
- Browser sessions: **incognito** → student (app); **normal window, tab 1** → `staff2` (app, QR Verification); **normal window, tab 2** → Swagger `http://127.0.0.1:8000/api/v1/docs`.
- **[D]** = needs the current time inside a reservation's check-in window (start … start + 15 min). In the evening, the admin may extend Study Room A/B closing time (on 4 Dec: to 23:59) and restore 22:00 afterwards.
- Future bookings use **7 Dec 2026**.
- Screenshots: `doc/screenshots/iteration-3/`.

**Status:** Pass · Fail · Blocked · Covered (developer test) · Not run

---

## 2. Developer test suite

| ID | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|
| DEV-01 | Full backend test suite on `main` | In `backend` with `(.venv)`: `pytest -v` | **68 passed** (36 original + 3 QR-13 + 9 spec v1.4 + 15 QR preview + 5 resource info) | 68 passed, 1 warning (library deprecation notice, not a test failure), on the tester's Windows machine. Evidence: DEV-01.png | Pass |

## 3. Two-step QR check-in (FR-08, BR-02, BR-03, R5, R6; Decision Report §5) – [D]

Student books **Study Room A** for today, start **T** a few minutes ahead, T–T+30 (**R-A**); and **Study Room B** the same way (**R-B**, for the expiry test). Staff (`staff2`) enters the QR token by hand (token from Swagger, `GET /reservations/{id}/qr` as the student).

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| IT3-01 | R6, #15 | Too early | Before T: R-A token + Study Room A → **Verify Identity** | "Check-in is only available during the allowed check-in period." No preview shown | Before the booking's start: "Check-in is only available during the allowed check-in period."; no preview. Evidence: IT3-01.png | Pass |
| IT3-02 | G19 | Wrong resource | R-A token + **Study Room B** | "QR code is not valid." | Executed with `staff`'s token for reservation 16 (a **Study Room B** booking) + **Study Room A**: "QR code is not valid."; no preview. Evidence: IT3-02.png | Pass |
| IT3-03 | G19 | Invalid token | Token `abc` + Study Room A | "QR code is not valid." – **identical** to IT3-02 (an attacker cannot tell the two apart) | "QR code is not valid." – same text as IT3-02. Evidence: IT3-03.png | Pass |
| IT3-04 | BR-03, #15 | Own reservation | `staff2`'s own reservation 7 token (from Swagger as `staff2`) + Study Room B | "You cannot verify your own reservation." | Executed as `staff` (Demo Staff), who owns reservation 16 (Study Room B, 7 Dec 14:00–15:00); same rule (BR-03). "You cannot verify your own reservation." Evidence: IT3-04.png | Pass |
| IT3-05 | FR-08, QR-12 | Preview shows the holder | After T: R-A token + Study Room A → Verify Identity | **Physical ID Check Required**: holder name "Demo Student", start and end time, **Cancel** and **Confirm Check-in** buttons. No e-mail or user ID | Preview for reservation 14: "Physical ID Check Required", "Demo Student", 2026-12-04 22:25 – 22:55, Cancel and Confirm Check-in, note "valid for up to 2 minutes". No e-mail or user ID. Evidence: IT3-05.png | Pass |
| IT3-06 | QR-16 | Preview changes nothing | While the preview is open: student's My Reservations | R-A still **Confirmed** | Student's My Reservations: Study Room A 22:25–22:55 still **Confirmed** while the preview was open. Evidence: IT3-06.png | Pass |
| IT3-07 | QR-16 | Cancel the preview | Click **Cancel** | Preview closes; R-A still Confirmed | Executed on a second booking R-C (reservation 18, Study Room A 22:55–23:20), because the first attempt clicked Cancel in Swagger instead of the preview. Preview → **Cancel**: preview closed; R-C still **Confirmed**. Evidence: IT3-07.png | Pass |
| IT3-08 | FR-08 | Confirm | Preview R-A again → **Confirm Check-in** | "Check-in Successful!"; student sees R-A **Checked In** | "Check-in Successful! Reservation checked in successfully. Reservation ID: 14"; admin records show 14 **Checked In**. Evidence: IT3-08.png, REG-05.png | Pass |
| IT3-09 | QR-05, #15 | Scan again | Preview R-A again | "This reservation is no longer eligible for check-in." | "This reservation is no longer eligible for check-in." Evidence: IT3-09.png | Pass |
| IT3-10 | AZ-44 | Preview expires after 2 minutes | After T: preview R-B; wait **more than 2 minutes**; **Confirm Check-in** | "The check-in preview has expired. Scan the QR code again."; R-B still Confirmed. A new preview + Confirm then works | Preview of R-C, waited about 2.5 minutes, Confirm → "The check-in preview has expired. Scan the QR code again." (IT3-10-a.png). New preview of R-B (reservation 15) + immediate Confirm → "Check-in Successful! … Reservation ID: 15" (IT3-10-b.png). R-C was not checked in and was later marked **No Show** by the no-show job (REG-05.png), as expected | Pass |

## 4. Retest of Issues #11, #12, #15

| ID | Issue | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|
| RT-11 | #11 | Student → My Reservations → **View QR Code** on a confirmed booking | QR page shows the resource **name** (e.g. "Resource: Study Room B"), not "Resource ID" | QR page shows the resource name instead of "Resource ID". Comment added to #11 (already closed). Evidence: RT-11.png | Pass |
| RT-12 | #12 | Student → My Reservations: booking 8 in the deactivated "UI Test Room" (3 Dec 12:00–13:00) | Shows **"UI Test Room"** and its location (or at least "Inactive resource"), not "Unknown Resource" | Booking 8 in the deactivated "UI Test Room" shows its name and location. Comment added to #12 (already closed). Evidence: RT-12.png | Pass |
| RT-15 | #15 | Result of IT3-01, IT3-04, IT3-09 | Each failure has its own message; invalid and wrong-resource QR stay identical (IT3-02, IT3-03) | IT3-01, IT3-04, IT3-09 each show their own message; IT3-02 and IT3-03 show the identical "QR code is not valid." Comment added to #15; issue closed | Pass |

Close an Issue with a comment when its retest passes.

## 5. API tests carried over from Iteration 2 (Swagger)

These were blocked by PR #9 or could only be run through the API. Use Swagger (`127.0.0.1:8000`) with the stated role.

| ID | Requirement | Title | Request | Expected (v1.4) | Actual | Status |
|---|---|---|---|---|---|---|
| TC-API-11 | AZ-25, G20 | Extra `user_id` in a booking | student: `POST /reservations` 7 Dec 16:00–17:00 Study Room B with `"user_id": 2` | **422 `VALIDATION_ERROR`**; no reservation | 422 `VALIDATION_ERROR` – "user_id: Extra inputs are not permitted". Was Blocked on 1 Dec (201). Evidence: TC-API-11.png | Pass |
| TC-API-26 | AZ-11, G5 | ADMIN cancels | admin: `POST /reservations/{a student's future booking}/cancel` | **403 `FORBIDDEN`**; booking unchanged | 403 `FORBIDDEN` ("You do not have permission for this action."). Was Blocked on 1 Dec (404). Evidence: TC-API-26.png | Pass |
| TC-API-27 | AZ-28 | QR of a cancelled booking | student: `GET /reservations/6/qr` | 409 `INVALID_STATUS`; no payload | 409 `INVALID_STATUS` – "No QR code is available for a CANCELLED reservation." Evidence: TC-API-27.png | Pass |
| TC-API-35 | AZ-32, G21 | Availability of an inactive resource | student: `GET /resources/{UI Test Room id}/availability` 7 Dec 10:00–11:00 | **404**. (admin: 200 with `reason: RESOURCE_INACTIVE`) | Student: 404 `NOT_FOUND` ("Resource not found."); admin: 200, `available: false`, `reason: RESOURCE_INACTIVE`. Was Blocked on 1 Dec. Evidence: TC-API-35.png, TC-API-35-admin.png | Pass |
| TC-API-38 | spec §6 | Closure ends before it starts | admin: `POST /admin/resources/1/unavailability` 7 Dec 15:00–14:00 | 400 `INVALID_INTERVAL` | 400 `INVALID_INTERVAL` – "ends_at must be after starts_at." Evidence: TC-API-38.png | Pass |
| TC-API-39 | spec §5 | Closure in the past | admin: same, 30 Nov 10:00–11:00 | 400 `INVALID_INTERVAL` | 400 `INVALID_INTERVAL` – "A closure must start in the future." Evidence: TC-API-39.png | Pass |
| TC-API-41 | FR-03 | Closure in the calendar | student: `GET /resources/1/occupied?date=2026-12-03&timezone=Europe/Istanbul` | Interval 10:30–11:30 of type `RESOURCE_CLOSURE`; no owner data | 200; one interval 10:30–11:30 of type `RESOURCE_CLOSURE`, plus `opens_at`/`closes_at`; no owner data. Evidence: TC-API-41.png | Pass |
| TC-API-44 | AZ-26 | User list without secrets | admin: `GET /admin/users` | 200; **no** `password_hash` or session fields in the raw response | 200; each user has only id, full_name, email, role, is_active, created_at; no password or session fields. Evidence: TC-API-44.png | Pass |
| TC-API-45 | AZ-21 | Non-admin calls admin endpoints directly | student: `GET /admin/usage` and `GET /admin/users` | 403 `FORBIDDEN` | `GET /admin/usage` and `GET /admin/users` as student: 403 `FORBIDDEN`. Evidence: TC-API-45-a.png, TC-API-45-b.png | Pass |
| TC-API-57 | AZ-20, G20 | Extra field on check-in | staff: `POST /check-ins/verify` with `qr_token`, `resource_id`, `confirmation_token` (any values) and `"verified_by": 1` | **422 `VALIDATION_ERROR`** (the request schema is checked first, so no real preview is needed) | 422 `VALIDATION_ERROR` – "verified_by: Extra inputs are not permitted". Was Blocked on 1 Dec. Evidence: TC-API-57.png | Pass |
| AZ-47 | spec §10 | Wrong role and no CSRF on preview | student, Authorize **logged out**: `POST /check-ins/preview` with any body | **403 `FORBIDDEN`** (role is checked before CSRF), not `CSRF_FAILED` | 403 `FORBIDDEN` (not `CSRF_FAILED`): role is checked before CSRF. Evidence: AZ-47.png | Pass |

**Covered by developer tests** (run in DEV-01): TC-API-23 (`test_cancel_rules`), TC-API-25 (`test_admin_cancel_is_403_and_non_owner_cancel_is_404`), TC-API-29/31 (`test_resource_create_update_and_hours_validation`), TC-API-33 (`test_admin_cannot_book_and_inactive_resource_rejected`), TC-API-37 (`test_closure_cancels_only_overlapping_future_confirmed`), TC-API-46 (`test_role_change_revokes_sessions_and_protects_last_admin`), TC-API-48 (`test_promotion_to_admin_cancels_future_confirmed_bookings`), TC-API-55/56 (`test_staff_cannot_verify_own_reservation`, `test_invalid_qr_wrong_resource_and_role_checks`), TC-API-58 (`test_cancel_rules`), TC-API-60 (`test_qr_after_grace_is_rejected_and_becomes_no_show`). Preview binding tests AZ-39–AZ-46: `tests/test_qr_preview.py`. TC-API-52/53 are covered by IT3-02/IT3-03.

## 6. Final regression on `main` `80ff5d6`

| ID | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|
| REG-01 | Login per role | student, staff2, admin | `/resources`, `/staff/check-in`, `/admin`; name and role in the navigation bar | student → `/resources` (Demo Student, Student); staff2 → `/staff/check-in` (Demo Staff 2, Staff); admin → `/admin` (Demo Admin, Administrator). Evidence: REG-01-student.png, REG-01-staff.png, REG-01-admin.png | Pass |
| REG-02 | Resource list and images | Student → Resources | 5 active resources with the new category images; filters work | 5 active resources with the new images; "Study Rooms" filter shows only Study Room A and B. Evidence: REG-01-student.png, REG-02.png | Pass |
| REG-03 | Book and cancel | Study Room B, 7 Dec 10:00–11:00 → Reserve → My Reservations → Cancel | Confirmed, then "Reservation cancelled successfully." | Reservation 19 Confirmed, then "Reservation cancelled successfully." and status Cancelled. Evidence: REG-04-list.png, REG-03.png | Pass |
| REG-04 | Reservation shows resource info | My Reservations and the confirmation page | Resource name and location shown | Confirmation page: "Resource: Study Room B", "Location: Library, Floor 2"; My Reservations shows name and location on every booking. Evidence: REG-04-confirmation.png, REG-04-list.png | Pass |
| REG-05 | Admin dashboard and records | Admin → Dashboard, Reservations | Counts and records load | Dashboard counts load (6 resources, 18 reservations, 3 checked in, 4 cancelled, 8 no-shows); Reservation Records list loads with resource and location. Evidence: REG-01-admin.png, REG-05.png | Pass |
| REG-06 | Closure | Admin → Maintenance → closure Study Room B 7 Dec 12:00–13:00 | "Closure scheduled successfully …" | "Closure scheduled successfully. 0 reservation(s) cancelled. 0 reservation(s) require manual review." Evidence: REG-06.png | Pass |
| REG-07 | Theme and privacy | Toggle theme; open Privacy Notice | Both work | Theme toggle switches light/dark; Privacy Notice page opens. Evidence: REG-07.png | Pass |
| REG-08 | Logout | Logout in each window | Back to `/login` | Both windows return to `/login`. Evidence: REG-08.png | Pass |

---

## 7. Defects and observations

| ID | GitHub Issue | Found in | Summary | Severity / type | Status |
|---|---|---|---|---|---|
| DEF-02 | [#19](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/19) | DEV-01 setup | Since PR #9, `docker compose up -d` (README "Run locally", step 1) also starts the API container on port 8000. A developer who then runs `uvicorn` locally, as the same README says, has two backends on port 8000; the health check returned "Internal Server Error". Workaround: `docker compose stop api` and `docker compose up -d db`. | Bug (documentation / setup) – Low | Fixed in `75ec5a8` (README step 1 now `docker compose up -d db`); retested 5 Dec – Closed |

## 8. Execution summary

| Area | Total | Pass | Fail | Blocked | Not run |
|---|---|---|---|---|---|
| Developer suite | 1 | 1 | 0 | 0 | 0 |
| Two-step QR [D] | 10 | 10 | 0 | 0 | 0 |
| Issue retests | 3 | 3 | 0 | 0 | 0 |
| API carried over | 11 | 11 | 0 | 0 | 0 |
| Final regression | 8 | 8 | 0 | 0 | 0 |
| **Total** | **33** | **33** | **0** | **0** | **0** |

---

*Prepared by Batuhan (QA). Draft written with AI assistance (Claude); test cases reviewed and executed by Batuhan.*
