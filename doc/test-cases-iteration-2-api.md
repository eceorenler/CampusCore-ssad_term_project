# CampusCore – Iteration 2 API Test Cases

| | |
|---|---|
| **Project** | CampusCore – Campus Resource Reservation and QR Check-in System (SWE307) |
| **Scope** | Iteration 2 backend features through the API: reservations, cancellation, QR, check-in, no-show, administration; authorization cases from Y2 v0.3 |
| **Tester** | Batuhan (QA / Test Engineer) |
| **Build under test** | `main` `70e9606` (backend `d5d6675`) unless stated otherwise |
| **Execution** | Sections 2–4 executed on 1 Dec 2026 (night) |
| **Requirement sources** | FR-01–FR-14, BR-01–BR-12; Backend Technical Specification v1.4 Final; Security & Privacy Decision Report (30 Nov); Y2 v0.3 (AZ), Y3 v0.2 (QR) |
| **Status** | Final – 21 passed on 1 Dec, 18 covered by UI tests; TC-API-11 (Blocked) and 9 more passed in Iteration 3; 12 covered by developer tests (see section 10) |

## 1. How to run these tests

**Tool:** Swagger UI (`/api/v1/docs`). After every login, copy `csrf_token` from the response and paste it into **Authorize → X-CSRF-Token** (needed for POST and PATCH).

**Three browser sessions at the same time** (browsers keep cookies per host name, and an incognito window has its own cookies):

| Window | Address | Logged in as |
|---|---|---|
| W1 – normal window | `http://127.0.0.1:8000/api/v1/docs` | `student@campus.test` |
| W2 – normal window, new tab | `http://localhost:8000/api/v1/docs` | `admin@campus.test` |
| W3 – incognito window | `http://127.0.0.1:8000/api/v1/docs` | `student2`, `staff` or `staff2` (log in again to switch) |

Do not use the frontend (`localhost:4200`) in the normal window during these tests: it shares cookies with W2.

**Run groups**

- **[N]** – can be run at any time (uses the future date **2 Dec 2026**).
- **[D]** – needs the current time inside a resource's opening hours (check-in and no-show). Run during the day.

**IDs in the seeded database** (check with `GET /api/v1/resources` and, as admin, `GET /api/v1/admin/users`):

| Resource | ID | Hours | | User | ID |
|---|---|---|---|---|---|
| Study Room A | 1 | 08:00–22:00 | | student | 1 |
| Study Room B | 2 | 08:00–22:00 | | student2 | 2 |
| Computer Lab 204 | 3 | 09:00–18:00 | | staff | 3 |
| Meeting Room M1 | 4 | 08:30–20:00 | | staff2 | 4 |
| Projector P-01 | 5 | 09:00–17:00 | | admin | 5 |

Reservation 1 already exists (student2, Study Room A, 30 Nov 14:00–15:00, `NO_SHOW`). Write down the `id` returned by each booking; later tests refer to them as **R01**, **R07**, etc.

**Body template for a booking** (times in Europe/Istanbul):

```json
{ "resource_id": 2, "start_time": "2026-12-02T10:00:00+03:00", "end_time": "2026-12-02T11:00:00+03:00" }
```

**Status:** Pass · Fail · Blocked (approved v1.4 behaviour not yet implemented, marked [DR≠C]; see test plan §7) · Covered (the same backend behaviour was verified by a passed UI test, which sends the same request) · Not run

---

## 2. Reservation creation (FR-04, FR-05, FR-13, BR-01, BR-04, BR-09, BR-11, R1, R2) – [N]

All on **Study Room B (2)**, **2 Dec 2026**, W1 (student) unless stated.

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-01 | FR-04 | Valid booking (**R01**) | `POST /reservations` 10:00–11:00 | 201, `status: CONFIRMED`, `qr_available: true` | 201, `CONFIRMED`, `qr_available: true`; **R01 = 2**. Evidence: TC-API-01.png | Pass | – |
| TC-API-02 | BR-01, R1 | Over 120 minutes | 10:00–12:01 | 400 `INVALID_DURATION` | 400 `INVALID_DURATION`. Evidence: TC-API-02.png | Pass | – |
| TC-API-03 | R1 | End before start | 11:00–10:00 | 400 `INVALID_DURATION` | 400 `INVALID_DURATION`. Evidence: TC-API-03.png | Pass | – |
| TC-API-04 | R1 | Start in the past | 30 Nov 2026 10:00–11:00 | 400 `START_TIME_IN_PAST` | 400 `START_TIME_IN_PAST`. Evidence: TC-API-04.png | Pass | – |
| TC-API-05 | FR-13, BR-09 | Outside opening hours | 21:30–22:30 | 409 `OUTSIDE_OPENING_HOURS` | 409 `OUTSIDE_OPENING_HOURS` ("Bookings must be between 08:00 and 22:00."). Evidence: TC-API-05.png | Pass | – |
| TC-API-06 | FR-05, BR-04 | Overlap with R01 | 10:30–11:30 | 409 `RESERVATION_CONFLICT` | 409 `RESERVATION_CONFLICT`. Evidence: TC-API-06.png | Pass | – |
| TC-API-07 | FR-05, spec §2 | Touching R01 (**R07**) | 11:00–12:00 | 201 `CONFIRMED` | 201, `CONFIRMED`; **R07 = 3**. Evidence: TC-API-07.png | Pass | – |
| TC-API-08 | NFR-03, AZ-04 | Missing CSRF token | Authorize → **Logout** (removes the token), then book 14:00–15:00; afterwards Authorize again | 403 `CSRF_FAILED`; no reservation created | 403 `CSRF_FAILED`; no reservation created. Evidence: TC-API-08.png | Pass | – |
| TC-API-09 | FR-04, AZ-07 | STAFF can book | W3 as `staff`: 13:00–14:00 | 201 `CONFIRMED` | 201, `CONFIRMED` (staff booking, id 4). Evidence: TC-API-09.png | Pass | – |
| TC-API-10 | BR-11, AZ-06 | ADMIN cannot book | W2 (admin): 15:00–16:00 | 403 `FORBIDDEN`; no reservation created | 403 `FORBIDDEN`. Evidence: TC-API-10.png | Pass | – |
| TC-API-11 | AZ-25, [DR] G20 | Extra `user_id` in the body | W1: 16:00–17:00 with `"user_id": 2` added | **v1.4:** 422 `VALIDATION_ERROR`, no reservation. Current code: field ignored, owner is student → record as **Blocked [DR≠C]** if 201 | 201 – reservation id 5 created; `user_id` field ignored, owner is the student (`user_id: 1`), so impersonation did not work, but the field is not rejected as v1.4 requires. Evidence: TC-API-11.png, TC-API-11-b.png | Blocked → Pass in Iteration 3 (TC-API-11) | – |

## 3. Listing, details and privacy (FR-03, FR-11, FR-12, NFR-08) – [N]

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-12 | FR-11, AZ-14 | Own reservations only | W1: `GET /reservations` | 200; only the student's reservations (R01, R07 and the TC-API-11 booking if one was created); not reservation 1 (student2) or the staff booking | 200; items: reservations 5, 3, 2 (all the student's, newest first); reservation 1 (student2) and 4 (staff) not listed. Evidence: TC-API-12.png | Pass | – |
| TC-API-13 | NFR-08, AZ-08 | Another student's reservation | W3 as `student2`: `GET /reservations/{R01}` | 404 `NOT_FOUND`; no data | 404 `NOT_FOUND` ("Reservation not found."). Evidence: TC-API-13.png | Pass | – |
| TC-API-14 | FR-12, AZ-09 | ADMIN reads any reservation | W2: `GET /reservations/{R01}` | 200 | 200; reservation 2 with `user_id: 1`. Evidence: TC-API-14.png | Pass | – |
| TC-API-15 | AZ-15, [DR] G4 | ADMIN uses the student list | W2: `GET /reservations` | 403 `FORBIDDEN` | 403 `FORBIDDEN`. Evidence: TC-API-15.png | Pass | – |
| TC-API-16 | FR-03, AZ-24 | Occupied intervals hide owners | W1: `GET /resources/2/occupied?date=2026-12-02&timezone=Europe/Istanbul` | 200; intervals 10:00–11:00, 11:00–12:00, 13:00–14:00 (and 16:00–17:00 if TC-API-11 created a booking) of type `RESERVATION`, plus `opens_at`/`closes_at`; no names, user IDs or QR data | 200; `opens_at` 08:00, `closes_at` 22:00; four `RESERVATION` intervals 10–11, 11–12, 13–14, 16–17; no names, user IDs or QR data. Evidence: TC-API-16.png | Pass | – |
| TC-API-17 | FR-03 | Availability preview shows the reason | W1: `GET /resources/2/availability` 10:30–11:30 | 200, `available: false`, `reason: RESERVATION_CONFLICT` | 200, `available: false`, `reason: RESERVATION_CONFLICT` (the reason exists in the API; see Issue #4). Evidence: TC-API-17.png | Pass | – |

## 4. QR code (FR-07, BR-05) – [N]

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-18 | FR-07, QR-15 | Owner gets the QR | W1: `GET /reservations/{R01}/qr` | 200, `qr_payload` present; response header `cache-control: no-store` | 200; `qr_payload` returned, `status: CONFIRMED`; header `cache-control: no-store`. Evidence: TC-API-18.png | Pass | – |
| TC-API-19 | FR-07, spec §10 | QR re-display | Repeat TC-API-18 | Same `qr_payload` as before | 200; same `qr_payload` as in TC-API-18. Evidence: TC-API-19.png | Pass | – |
| TC-API-20 | AZ-12 | Another student asks for the QR | W3 as `student2`: `GET /reservations/{R01}/qr` | 404; no payload | 404 `NOT_FOUND`; no payload. Evidence: TC-API-20.png | Pass | – |
| TC-API-21 | AZ-13 | ADMIN asks for the QR | W2: `GET /reservations/{R01}/qr` | 404; no payload | 404 `NOT_FOUND`; no payload. Evidence: TC-API-21.jpeg (admin and student2 side by side) | Pass | – |

## 5. Cancellation (FR-06, BR-06/BR-07, R4) – [N]

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-22 | FR-06 | Owner cancels a future booking | W1: `POST /reservations/{R07}/cancel` | 200, `status: CANCELLED` | Covered by UI-18 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-23 | R8 | Cancel twice | Repeat TC-API-22 | 409 `INVALID_STATUS` | Covered by developer test `test_cancel_rules`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-24 | FR-05 | Cancelled time is free again | W1: book Study Room B 11:00–12:00 again | 201 `CONFIRMED` | Covered by UI-20 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-25 | AZ-10 | Another student cancels | W3 as `student2`: `POST /reservations/{R01}/cancel` | 404; R01 stays `CONFIRMED` | Covered by developer test `test_admin_cancel_is_403_and_non_owner_cancel_is_404`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-26 | AZ-11, [DR] G5 | ADMIN cancels | W2: `POST /reservations/{R01}/cancel` | **v1.4:** 403 `FORBIDDEN`, R01 stays `CONFIRMED`. Current code: 404 → **Blocked [DR≠C]** | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-26) | Pass (Iteration 3) | |
| TC-API-27 | AZ-28 | QR of a cancelled booking | W1: `GET /reservations/{R07}/qr` | 409 `INVALID_STATUS`; no payload | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-27) | Pass (Iteration 3) | |

## 6. Resource administration (FR-10, FR-13, BR-07, BR-12) – [N]

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-28 | FR-10 | Create a resource (**RES-QA**) | W2: `POST /admin/resources` `{"name":"QA Test Room","type":"STUDY_ROOM","location":"Test","capacity":2,"opens_at":"08:00:00","closes_at":"22:00:00"}` | 201, `is_active: true` | Covered by UI-35 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-29 | FR-13 | Invalid hours on create | W2: same body with name "QA Bad Room", `opens_at` 10:00, `closes_at` 09:00 | 422 `VALIDATION_ERROR`; no resource created | Covered by developer test `test_resource_create_update_and_hours_validation`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-30 | FR-10 | Edit a resource | W2: `PATCH /admin/resources/{RES-QA}` `{"capacity":3}` | 200, `capacity: 3` | Covered by UI-37 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-31 | FR-13 | Invalid hours on edit | W2: `PATCH /admin/resources/{RES-QA}` `{"opens_at":"23:00:00"}` | 422 `VALIDATION_ERROR` | Covered by developer test `test_resource_create_update_and_hours_validation`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-32 | BR-12 | Deactivation keeps existing bookings | 1) W1 books RES-QA 2 Dec 15:00–16:00 (**R32**) 2) W2: `POST /admin/resources/{RES-QA}/deactivate` 3) W1: `GET /reservations/{R32}` | Step 2: 200, `is_active: false`. Step 3: R32 still `CONFIRMED` | Covered by UI-38 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-33 | BR-07, AZ-29 | Deactivated resource is hidden from users | W1: `GET /resources` and `GET /resources/{RES-QA}`; then book RES-QA 2 Dec 17:00–18:00 | Not in the list; detail 404; booking 409 `RESOURCE_INACTIVE` | Covered by developer test `test_admin_cannot_book_and_inactive_resource_rejected`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-34 | AZ-30, [DR] G8 | ADMIN still sees it | W2: `GET /resources` | RES-QA listed with `is_active: false` | Covered by UI-38 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-35 | AZ-32, [DR] G21 | Availability of an inactive resource | W1: `GET /resources/{RES-QA}/availability` 2 Dec 17:00–18:00 | **v1.4:** 404. Current code: 200 with `reason: RESOURCE_INACTIVE` → **Blocked [DR≠C]** | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-35) | Pass (Iteration 3) | |

## 7. Maintenance closures (FR-14, BR-10, R10) – [N]

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-36 | FR-14, BR-10 | Closure cancels only overlapping future bookings | 1) W1 books **Study Room A (1)** 2 Dec 10:00–11:00 (**R36a**) and 12:00–13:00 (**R36b**) 2) W2: `POST /admin/resources/1/unavailability` `{"starts_at":"2026-12-02T10:30:00+03:00","ends_at":"2026-12-02T11:30:00+03:00","reason":"Maintenance"}` 3) W1: `GET /reservations` | Step 2: 201, `cancelled_reservation_ids` = [R36a]. Step 3: R36a `CANCELLED` with `cancellation_reason: RESOURCE_CLOSURE`; R36b still `CONFIRMED` | Covered by UI-39 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-37 | BR-10 | Booking inside a closure | W1: book Study Room A 2 Dec 11:00–12:00 | 409 `RESOURCE_CLOSED` | Covered by developer test `test_closure_cancels_only_overlapping_future_confirmed`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-38 | spec §6 | Closure ends before it starts | W2: closure 2 Dec 15:00–14:00 | 400 `INVALID_INTERVAL` | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-38) | Pass (Iteration 3) | |
| TC-API-39 | spec §5 | Closure in the past | W2: closure 30 Nov 10:00–11:00 | 400 `INVALID_INTERVAL` | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-39) | Pass (Iteration 3) | |
| TC-API-40 | FR-10 | List closures | W2: `GET /admin/resources/1/unavailability` | 200; the closure of TC-API-36 | Covered by UI-41 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-41 | FR-03 | Closure shown in the calendar | W1: `GET /resources/1/occupied?date=2026-12-02&timezone=Europe/Istanbul` | Interval 10:30–11:30 of type `RESOURCE_CLOSURE` | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-41) | Pass (Iteration 3) | |

## 8. Records, usage and users (FR-01, FR-12, R9) – [N]

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-42 | FR-12 | ADMIN reservation records | W2: `GET /admin/reservations?resource_id=2` | 200; Study Room B reservations of all users | Covered by UI-43 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-43 | FR-12, spec §10 | Usage counts | W2: `GET /admin/usage` | 200; exactly five fields: `total_reservations`, `checked_in`, `cancelled`, `no_show`, `total_resources` | Covered by UI-33 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-44 | AZ-26 | User list without secrets | W2: `GET /admin/users` | 200; no password hash or session data | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-44) | Pass (Iteration 3) | |
| TC-API-45 | AZ-21, AZ-27 | Non-admins blocked from admin endpoints | W1: `GET /admin/users`, `GET /admin/usage`, `POST /admin/resources`; W3 as `staff`: `GET /admin/usage` | 403 `FORBIDDEN` for each | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-45) | Pass (Iteration 3) | |
| TC-API-46 | AZ-22 | Role change ends the user's session | 1) W3 as `student2` 2) W2: `PATCH /admin/users/2/role` `{"role":"STAFF"}` 3) W3: `GET /auth/me` 4) W2: set the role back to `STUDENT` | Step 2: 200. Step 3: 401 `UNAUTHENTICATED` | Covered by developer test `test_role_change_revokes_sessions_and_protects_last_admin`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-47 | AZ-23 | Last admin cannot be demoted | W2: `PATCH /admin/users/5/role` `{"role":"STUDENT"}` | 409 `LAST_ADMIN`; role unchanged | Covered by UI-46 (`test-cases-iteration-2-ui.md`, passed 1 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-48 | AZ-38, [DR] SG-13 | Promotion to ADMIN cancels future bookings | – | **Blocked [DR≠C]** until implemented; not run | Covered by developer test `test_promotion_to_admin_cancels_future_confirmed_bookings`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |

## 9. Check-in and no-show (FR-08, FR-09, BR-02, BR-03, BR-08, R5–R7) – [D]

Run during opening hours. Use **Meeting Room M1 (4)** today, with a start time a few minutes in the future (**T**). Book as student (W1) unless stated; verify as `staff2` (W3) with `POST /check-ins/verify` `{"qr_token":"<qr_payload>","resource_id":4}`.

| ID | Requirement | Title | Request | Expected | Actual | Status | Issue |
|---|---|---|---|---|---|---|---|
| TC-API-49 | R6, QR-07 | Scan before the start | Book T–T+30 min (**R49**), get its QR; verify before T | 409 `CHECK_IN_WINDOW_CLOSED`; R49 stays `CONFIRMED` | Covered by UI-24 (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-50 | FR-08, QR-08, QR-12 | Scan inside the window | Verify R49 after T (within 15 min) | 200, `status: CHECKED_IN`, `holder_name` present, no e-mail or user ID | Covered by UI-25 (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-51 | QR-05 | Second scan | Verify R49 again | 409 `INVALID_STATUS` | Covered by UI-26 (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-52 | QR-11, [DR] G19 | Wrong resource | Verify R49's QR with `resource_id` 1 | 400 `INVALID_QR` | Covered by UI-27 (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-53 | spec §6 | Unknown token | Verify with `qr_token` `"abc"` | 400 `INVALID_QR` | Covered by UI-28 (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-54 | BR-03, AZ-18 | STAFF verifies own booking | W3 as `staff`: book T2, get QR; verify as `staff` after T2 | 409 `SELF_CHECK_IN_FORBIDDEN`; no check-in | Covered by UI-29 (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-55 | AZ-19 | Another STAFF verifies it | W3 as `staff2`: verify the booking of TC-API-54 | 200 `CHECKED_IN` | Covered by developer test `test_staff_cannot_verify_own_reservation`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-56 | AZ-16, AZ-17 | Student or admin tries to verify | W1 and W2: verify any valid QR | 403 `FORBIDDEN` | Covered by developer test `test_invalid_qr_wrong_resource_and_role_checks`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-57 | AZ-20, [DR] G20 | Extra verifier field | Verify with `"verified_by": 1` added | **v1.4:** 422 `VALIDATION_ERROR`. Current code: field ignored → **Blocked [DR≠C]** | Executed in Iteration 3 on `80ff5d6`, see `test-cases-iteration-3.md` §5 (TC-API-57) | Pass (Iteration 3) | |
| TC-API-58 | BR-06, R4 | Cancel after the start | Cancel a booking whose start time has passed | 409 `CANCELLATION_WINDOW_CLOSED` | Covered by developer test `test_cancel_rules`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-59 | FR-09, BR-08, R7 | No-show releases the time | Book T3–T3+60 min (**R59**), no check-in; after T3 + 16 min check `GET /reservations/{R59}`; then book the same room for the rest of R59's time | `NO_SHOW` (within ~1 minute after T3+15); new booking 201 | Covered by UI-31 (released time: developer tests) (`test-cases-iteration-2-ui.md`, passed 2 Dec) – same backend request sent from the screen | Covered | – |
| TC-API-60 | R6, R7 | Scan after the grace period | Verify R59's QR after T3 + 15 min | 409 `CHECK_IN_WINDOW_CLOSED`; status `NO_SHOW` | Covered by developer test `test_qr_after_grace_is_rejected_and_becomes_no_show`; suite passed on `80ff5d6` (DEV-01, Iteration 3) | Covered (developer test) | |
| TC-API-61 | FR-09 | No-show in real time (observed) | Reservation 1 (student2, Study Room A, 30 Nov 14:00–15:00) | `NO_SHOW` on 1 Dec. **Done 1 Dec – Pass** (evidence: NO-SHOW-realtime-check.png) | `status: NO_SHOW` | Pass | – |

---

## 10. Execution summary

| Area | Total | Pass | Covered by UI | Fail | Blocked | Not run |
|---|---|---|---|---|---|---|
| Reservation creation | 11 | 10 | 0 | 0 | 1 | 0 |
| Listing, details, privacy | 6 | 6 | 0 | 0 | 0 | 0 |
| QR code | 4 | 4 | 0 | 0 | 0 | 0 |
| Cancellation | 6 | 0 | 2 | 0 | 0 | 4 |
| Resource administration | 8 | 0 | 4 | 0 | 0 | 4 |
| Maintenance closures | 6 | 0 | 2 | 0 | 0 | 4 |
| Records, usage, users | 7 | 0 | 3 | 0 | 0 | 4 |
| Check-in and no-show | 13 | 1 | 7 | 0 | 0 | 5 |
| **Total** | **61** | **21** | **18** | **0** | **1** | **21** |

**Final status (after Iteration 3, build `80ff5d6`):**

| Total | Pass | Covered by UI | Covered by developer tests | Fail | Blocked | Not run |
|---|---|---|---|---|---|---|
| 61 | 31 (21 on 1 Dec + 10 in Iteration 3) | 18 | 12 | 0 | 0 | 0 |

The API-only cases that remained on 1 Dec (error codes, direct-request authorization, `[DR≠C]` cases) were executed in Iteration 3 (`test-cases-iteration-3.md` §5) or are covered by developer tests.

---

*Prepared by Batuhan (QA). Draft written with AI assistance (Claude); test cases reviewed and executed by Batuhan.*
