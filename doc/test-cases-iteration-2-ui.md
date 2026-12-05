# CampusCore – Iteration 2 UI Test Cases

| | |
|---|---|
| **Project** | CampusCore – Campus Resource Reservation and QR Check-in System (SWE307) |
| **Scope** | Iteration 2 screens (PR #8): reservation form and confirmation, My Reservations, QR display, staff check-in, admin screens, privacy notice, light/dark theme; retest of Issues #3–#5; regression of Iteration 1 |
| **Tester** | Batuhan (QA / Test Engineer) |
| **Build under test** | `main` `a2dd904` (PR #8 merged 1 Dec 18:01; backend `d5d6675`, before PRs #9/#10) |
| **Requirement sources** | FR-01–FR-14, BR-01–BR-12, NFR-01, NFR-08; Backend Technical Specification v1.4 Final; frontend README (Iteration 2) |
| **Status** | Executed 1–2 Dec 2026 – 48 passed (1 of them found DEF-01), 1 covered by developer tests, 1 optional not run; defects and observations in section 11 |

## 1. How to run these tests

- Backend running (`uvicorn app.main:app --reload`) and frontend running (`npm start`).
- **Two browser sessions at the same time** on `http://localhost:4200`:
  - **Incognito window** → `student@campus.test`
  - **Normal window** → `staff2@campus.test`, later `admin@campus.test` (log out and in to switch)
- Close the Swagger tabs on `localhost:8000` in the normal window: they share cookies with the app.
- **[D]** = needs the current time inside opening hours (check-in and no-show). Everything else can run at any time.
- Use **3 Dec 2026** for future bookings, so the API test data on 2 Dec is not affected.
- Screenshots: `doc/screenshots/iteration-2/UI-xx.png`.

**Status:** Pass · Fail · Blocked · Not run

---

## 2. Retest of Iteration 1 observations (Issues #3–#5)

| ID | Issue | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|
| UI-01 | #3 user name and role | Log in as student, then as staff | The navigation bar shows the user's name and role (e.g. "Demo Student · Student") | Student: "Demo Student · Student"; staff: "Demo Staff 2 · Staff"; admin: "Demo Admin · Administrator". Evidence: UI-01.png, UI-05.png, UI-06.png | Pass |
| UI-02 | #4 availability reason | Study Room A details: 3 Dec 07:30–08:30 → **Check Availability** | "The selected time is outside the resource's opening hours." (not the generic message) | The form validates the hours before calling the API: "Reservations must be between 08:00 and 22:00." shown in red; Check Availability and Reserve Now disabled. The reason is shown (better than the expected text, it also names the hours). Evidence: UI-02.png | Pass |
| UI-03 | #5 filter label | Resource list filters | Button reads "Meeting Rooms" | Filter button reads "Meeting Rooms". Evidence: UI-01.png | Pass |

If a retest passes, close the Issue with a comment: "Retested on `a2dd904` (UI-0x): fixed."

## 3. Login and navigation per role (FR-01, NFR-03) – regression of Iteration 1

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-04 | FR-01 | Student login (TC-L-01) | Log in as `student` | `/resources`; student navigation (Resources, My Reservations) | Redirected to `/resources`; navigation shows Resources, My Reservations, theme toggle, "Demo Student · Student", Logout. Evidence: UI-01.png | Pass |
| UI-05 | FR-01 | Staff login (TC-L-02, changed) | Log in as `staff2` | `/staff/check-in` (new in Iteration 2); staff navigation includes the check-in screen | Redirected to `/staff/check-in` ("QR Check-in Verification"); navigation: Resources, My Reservations, QR Verification; "Demo Staff 2 · Staff". Evidence: UI-05.png | Pass |
| UI-06 | FR-01, R9 | Admin login (TC-L-03, changed) | Log in as `admin` | `/admin` dashboard (replaces the Iteration 1 message "Admin features will be available in Iteration 2") | Redirected to `/admin` (Admin Dashboard); navigation: Dashboard, Resources, Maintenance, Reservations, Users; "Demo Admin · Administrator". Evidence: UI-06.png | Pass |
| UI-07 | NFR-03 | Student cannot open staff or admin pages | As student, type `localhost:4200/staff/check-in`, then `localhost:4200/admin` | Redirected away; staff and admin pages are not shown | Both `/staff/check-in` and `/admin` redirected to `/resources`; no staff or admin content shown. | Pass |
| UI-08 | NFR-03 | Staff cannot open admin pages | As staff, type `localhost:4200/admin/users` | Redirected away; admin page not shown | `/admin/users` redirected to `/staff/check-in`; no admin content shown. | Pass |
| UI-09 | – | Iteration 1 smoke test | Quickly repeat TC-L-04 (wrong password), TC-S-04 (logout), TC-R-02 (filters), TC-D-01 (details) | Same results as on 29 Nov | TC-L-04, TC-S-04, TC-R-02, TC-D-01 repeated: same results as on 29 Nov. | Pass |

## 4. Reservation from the screen (FR-04, FR-05, FR-13, BR-01, BR-04)

Incognito window, student, **Study Room B**, date **3 Dec 2026**.

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-10 | FR-04 | Book a free slot | 10:00–11:00 → **Check Availability** → **Reserve Now** | "The selected time is available."; then the **Reservation Confirmed!** page with resource, date, time and status Confirmed | "The selected time is available." (green); Reserve Now → "Reservation Confirmed!" with Reservation ID #6, Study Room B, 2026-12-03, 10:00–11:00, Status: Confirmed. Evidence: UI-10-a.png, UI-10-b.png | Pass |
| UI-11 | FR-04 | Reserve without checking first | Change the time to 12:00–13:00 and click **Reserve Now** directly (if enabled) | Either the button is disabled or "Please check availability before making a reservation." | Reserve Now is disabled (grey) until availability has been checked. | Pass |
| UI-12 | FR-05 | Conflict message | 10:30–11:30 → **Check Availability** | "This time slot is already reserved. Please select another time."; no booking possible | "This time slot is already reserved. Please select another time." (red); Reserve Now disabled. Evidence: UI-12.png | Pass |
| UI-13 | BR-01 | Over 120 minutes | 13:00–15:01 | "Reservations cannot exceed 120 minutes." (or the availability check refuses it) | "Reservations cannot exceed 120 minutes." shown at once; both buttons disabled. Evidence: UI-13.png | Pass |
| UI-14 | R1 | Past time | 28 Nov 2026 10:00–11:00 | Message about a future start ("Reservation must start in the future." or similar) | Field message "Reservation date cannot be in the past." and "Reservation must start in the future."; both buttons disabled. Evidence: UI-14.png | Pass |
| UI-15 | FR-04 | STAFF can book from the screen | Normal window as `staff2`: Resources → Study Room B → 3 Dec 14:00–15:00 → Reserve | Reservation Confirmed! | `staff2`: "Reservation Confirmed!" with Reservation ID #7, Study Room B, 2026-12-03, 14:00–15:00. Evidence: UI-15.png | Pass |

## 5. My Reservations and cancellation (FR-06, FR-11, BR-06/BR-07)

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-16 | FR-11 | List and status badges | Student → **My Reservations** | Own reservations only, with status badges (Confirmed / Cancelled / No-show / Checked in); includes the 2 Dec API bookings and UI-10 | Only the student's bookings, all "Confirmed": Study Room B 3 Dec 10–11 and 2 Dec 16–17, 11–12, 10–11; no staff or student2 bookings. Evidence: UI-16.png | Pass |
| UI-17 | FR-11 | Status filters | Click **All**, **Upcoming**, **Completed**, **Cancelled** | Each filter shows only matching reservations; empty filter shows "No reservations found in this category." | Filters switch the list; Completed (and Cancelled before UI-18) show "No reservations found in this category." Evidence: UI-17.png | Pass |
| UI-18 | FR-06 | Cancel with confirmation | On the UI-10 booking: **Cancel Reservation** → modal "Cancel Reservation?" → confirm | "Reservation cancelled successfully."; status becomes Cancelled; it appears under **Cancelled** | Modal "Cancel Reservation?" with the booking details, Keep Reservation / Yes, Cancel Reservation; after confirming: "Reservation cancelled successfully.", badge Cancelled, listed under Cancelled. Evidence: UI-18-a.png, UI-18-b.png | Pass |
| UI-19 | FR-06 | Keep the booking | Open the cancel modal on another booking and close it / choose keep | Modal closes; booking unchanged | Keep Reservation closed the modal; the booking stayed Confirmed. | Pass |
| UI-20 | FR-05 | Cancelled time is free | Study Room B 3 Dec 10:00–11:00 → Check Availability | "The selected time is available." | Study Room B 3 Dec 10:00–11:00: "The selected time is available." Evidence: UI-20.png | Pass |

## 6. QR code display (FR-07, BR-05)

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-21 | FR-07 | QR for a confirmed booking | My Reservations → a Confirmed booking → QR button | **Reservation QR Code** page with a QR image and booking details | "Reservation QR Code" page with QR image, "Reservation #2", date, time, Confirmed. Resource shown as "Resource ID: 2" instead of its name (see OBS-04). Evidence: UI-21.png | Pass |
| UI-22 | FR-07 | No QR for other statuses | Cancelled or No-show bookings | No QR button; opening `localhost:4200/my-reservations/<cancelled id>/qr` shows "QR Code Unavailable" | No View QR Code button on the cancelled booking; `/my-reservations/6/qr`: "QR Code Unavailable – This reservation has been cancelled. A QR code is no longer available." Evidence: UI-22.png | Pass |
| UI-23 | NFR-08 | Another user's QR | As student, open `localhost:4200/my-reservations/4/qr` (staff's booking) | "Reservation not found" or "QR Code Unavailable"; no QR shown | `/my-reservations/7/qr`: "Unable to Load QR Code – Reservation not found or unavailable."; no QR shown. Evidence: UI-23.png | Pass |

## 7. Staff check-in (FR-08, BR-02, BR-03, R5, R6) – [D]

Meeting Room M1 (08:30–20:00), today, start time **T** a few minutes in the future.

> **Executed on 2 Dec 2026 in the evening:** Study Room A (check-in, reservation 10) and Study Room B (no-show, reservation 11), both 21:50–22:20, instead of Meeting Room M1, which was already closed. The rules under test are the same for every resource. To keep the bookings inside opening hours, the admin temporarily changed the closing time of Study Room A and B to 23:00 (admin edit screen, FR-13) and restored 22:00 after the tests. Student books in the incognito window and opens the QR page; staff (`staff2`) uses **QR Check-in Verification** in the normal window. To enter the token by hand, copy it from Swagger (`GET /reservations/{id}/qr`, as the student, on `127.0.0.1:8000`) or scan the QR image with the camera.

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-24 | R6 | Scan before the start | Staff enters the QR token and selects Meeting Room M1 before T | "Verification Failed" with a message; booking stays Confirmed | Before the start: "Verification Failed – Verification failed. Please check the QR code and selected resource." Evidence: UI-24.png | Pass |
| UI-25 | FR-08, BR-02 | Successful check-in | Same after T (within 15 min) | **Check-in Successful!**, "Reservation Holder: Demo Student", "Please compare the holder's name with their student ID card." Student's My Reservations shows Checked in | "Check-in Successful! Reservation checked in successfully. Reservation ID: 10. Reservation Holder: Demo Student. Please compare the holder's name with their student ID card." Student's My Reservations (Completed): Study Room A 21:50–22:20 "Checked In". Evidence: UI-25.png, UI-25-Checked-in.png | Pass |
| UI-26 | QR-05 | Second scan | Verify the same token again | "Verification Failed"; still one check-in | Second scan of the same token: "Verification Failed – Verification failed. Please check the QR code and selected resource." Evidence: UI-26.png | Pass |
| UI-27 | G19 | Wrong resource | Valid token, but Study Room A selected | "Verification Failed" | Valid token, Study Room B selected: "Verification Failed – Verification failed. Please check the QR code and selected resource." Evidence: UI-27.png | Pass |
| UI-28 | spec §6 | Invalid token | Token `abc` | "Verification Failed" | Token `abc`: "Verification Failed – Verification failed. Please check the QR code and selected resource." Evidence: UI-28.png | Pass |
| UI-29 | BR-03 | Staff's own booking | `staff2` books M1 (T2), then tries to verify their own QR after T2 | "Verification Failed"; no check-in | `staff2` entered the QR of their own reservation 7 (Study Room B): "Verification Failed – Verification failed. Please check the QR code and selected resource." No check-in. Evidence: UI-29.png | Pass |
| UI-30 | FR-08 | Camera scan (optional) | **Start** scanner, show the student's QR (e.g. on a phone) to the camera | Token read automatically; result as in UI-25 | Not run (optional; a laptop camera cannot scan a QR shown on the same screen). | Not run |

Note for UI-24, UI-26–UI-29: record the exact message shown. If every failure shows the same text, note whether the staff member can tell what went wrong (too early, already checked in, wrong room, own booking).

## 8. No-show on the screen (FR-09, BR-08) – [D]

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-31 | FR-09, BR-08 | No-show appears for the student | Student books M1 for today, start T3 a few minutes ahead; nobody checks in; wait until T3 + 16 min; refresh My Reservations | Status badge No-show; no QR or cancel button | Reservation 11 (Study Room B, 21:50–22:20, no check-in) shows "No Show" after the grace period; no QR or cancel button. The earlier 2 Dec API bookings also show No Show. Evidence: UI-31.png | Pass |
| UI-32 | FR-09 | Released time can be booked | After UI-31: check availability for the rest of that booking's time | Available | **Executed with the wrong interval:** availability was checked for 22:20–23:00, which is after reservation 11 ended, so it does not show that the unused time was released. The interval inside the booking (e.g. 22:10–22:20) had already passed. Release of the remaining time is covered by the passed developer tests `test_no_show_job_releases_slot` and `test_missed_check_in_releases_slot_even_before_job_runs` (39/39 run, 1 Dec). Evidence: UI-32.png | Covered (developer tests) |

## 9. Admin screens (FR-10, FR-12, FR-13, FR-14, BR-07, BR-10, BR-12)

Normal window, `admin@campus.test`.

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-33 | FR-12 | Dashboard statistics | Open `/admin` | Five counts (total reservations, checked in, cancelled, no-show, total resources) matching `GET /admin/usage` | Total Resources 5, Total Reservations 5, Checked-in 0, Cancelled 0, No-Shows 1 – matches the data at that time (reservations 1–5; reservation 1 NO_SHOW). Evidence: UI-06.png | Pass |
| UI-34 | FR-10 | Resource list | Admin → Resources | All resources, including inactive ones, with their status | All 5 resources listed as Active with type, location, capacity, Edit and Deactivate. Evidence: UI-34.png | Pass |
| UI-35 | FR-10, FR-13 | Create a resource | **New resource**: name "UI Test Room", Study Room, capacity 3, 08:00–20:00 → save | Saved; appears in the list as active; visible to the student | "UI Test Room" (STUDY_ROOM, Test Building, capacity 3) added as Active. Evidence: UI-35.png | Pass |
| UI-36 | FR-13 | Invalid hours | New resource with opening 18:00, closing 09:00 | "Closing time must be after opening time."; not saved | "Closing time must be after opening time." under the field and "Please correct the highlighted fields before continuing."; not saved (the empty required Location field was also highlighted). Evidence: UI-36.png | Pass |
| UI-37 | FR-10 | Edit a resource | Edit "UI Test Room": capacity 4 → save | Saved; list shows 4 | Capacity of UI Test Room changed to 4. Evidence: UI-37.png | Pass |
| UI-38 | BR-07, BR-12 | Deactivate with confirmation | Student books "UI Test Room" on 3 Dec; admin → **Deactivate** → "Deactivate Resource?" → **Deactivate Resource** | "Resource deactivated successfully."; shown as inactive for admin; hidden from the student's list; the student's booking stays Confirmed | Modal "Deactivate Resource?" warns that existing reservations are not cancelled; after confirming: "Resource deactivated successfully.", status Inactive. Student: UI Test Room no longer listed; the 3 Dec 12:00–13:00 booking stays **Confirmed** (BR-12 met), but My Reservations shows it as **"Unknown Resource – Location unavailable"** (see DEF-01). Evidence: UI-38-a.png, UI-38-b.png, UI-38-c.png | Pass – DEF-01 |
| UI-39 | FR-14, BR-10 | Schedule a closure | Student books Study Room A 3 Dec 10:00–11:00; admin → Maintenance → new closure for Study Room A 3 Dec 10:30–11:30 | Saved with "1 reservation(s) cancelled. 0 reservation(s) require manual review."; the student's booking shows Cancelled | Student booked Study Room A 3 Dec 10:00–11:00; admin scheduled a closure 10:30–11:30 (form warns that overlapping future confirmed bookings are cancelled): "Closure scheduled successfully. 1 reservation(s) cancelled. 0 reservation(s) require manual review." The student's booking now shows Cancelled. Evidence: UI-39-a.png, UI-39-b.png | Pass |
| UI-40 | FR-14 | Closure validation | New closure ending before it starts; and one in the past | "End date and time must be after the start." / "Maintenance closures must start in the future." | End before start: "End date and time must be after the start."; past date: "Maintenance closures must start in the future." Not saved. Evidence: UI-40-a.png, UI-40-b.png | Pass |
| UI-41 | FR-10 | Closure list | Admin → Maintenance | The UI-39 closure is listed | Maintenance Closures lists Study Room A, December 3, 2026, 10:30–11:30, Reason: Maintenance, status Scheduled. Evidence: UI-41.png | Pass |
| UI-42 | FR-14 | Closure shown to users | Student: Study Room A 3 Dec 11:00–12:00 → Check Availability | "This resource is unavailable due to a scheduled closure. Please select another time." | "This resource is unavailable due to a scheduled closure. Please select another time."; Reserve Now disabled. Issue #4 closed after this retest. Evidence: UI-42.png | Pass |
| UI-43 | FR-12 | Reservation records | Admin → Reservations; filter by resource and status | Records of all users; filters work; pagination works | Reservation Records with filters (resource, status, from/to date); Study Room B + Cancelled shows only reservation 6. Evidence: UI-43.png | Pass |
| UI-44 | FR-01 | User list and search | Admin → Users; search "student"; filter by role | Matching users only; no passwords shown | Search "Student" → Demo Student, Demo Student 2; role filter Staff → Demo Staff, Demo Staff 2; columns: name, e-mail, role, status, actions – no password data. Evidence: UI-44-a.png, UI-44-b.png | Pass |
| UI-45 | FR-01, R9 | Change a role with confirmation | Change `student2` to STAFF → **Confirm Change**; then change back to STUDENT | Role updated each time with a success message | Change User Role modal warns that the user's sessions are revoked; Confirm Change → "Demo Student 2's role was changed to Staff successfully." Evidence: UI-45-a.png, UI-45-b.png | Pass |
| UI-46 | R9 | Last admin protection | Try to change `admin` to another role | "The last active administrator cannot be demoted."; role unchanged | Changing Demo Admin to Student: "The last active administrator cannot be demoted."; role unchanged (the modal also warns that the admin would be redirected to login). Evidence: UI-46.png | Pass |

## 10. Shared features (NFR-01, NFR-06, privacy)

| ID | Requirement | Title | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| UI-47 | KVKK (Y4) | Privacy notice | Login page → **Privacy Notice** link | Public privacy notice page opens without login; plain text | Login → Privacy Notice opens `/privacy` without login: plain-text notice (data used, purpose, sharing, rights) and a "Course Demo" note that all accounts are fictional. Evidence: UI-47.png | Pass |
| UI-48 | NFR-01 | Dark theme | Switch the theme toggle on the login page, resource list, My Reservations, staff check-in and admin dashboard | All text, buttons and messages readable in dark mode; no white boxes with white text | Light theme on resource list and admin dashboard (and login, My Reservations): all text, buttons and counts readable; dark theme used in all other screenshots. Evidence: UI-48-a.png, UI-48-b.png | Pass |
| UI-49 | NFR-01 | Theme remembered | Switch to dark, refresh the page | Theme stays dark | After switching to light and pressing F5, the page stays in light theme. | Pass |
| UI-50 | NFR-06 | Narrow window (responsive) | Make the browser window narrow (or Chrome DevTools phone view) on the resource list and reservation form | Layout adapts; no content cut off | Chrome device view iPhone 16 Pro Max (440×956): navigation and filters wrap onto new lines, cards use full width, nothing cut off. Evidence: UI-50.png | Pass |

---

## 11. Defects and observations

| ID | GitHub Issue | Found in | Summary | Severity / type | Status |
|---|---|---|---|---|---|
| DEF-01 | [#12](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/12) | UI-38 | After an admin deactivates a resource, the student's still-valid (Confirmed) booking for it appears in My Reservations as "Unknown Resource – Location unavailable". The screen takes resource names from `GET /resources`, which returns only active resources to students. The student cannot see which room the booking is for. | Bug / Medium | Closed – fixed, retested in Iteration 3 (RT-12 Pass) |
| OBS-04 | [#11](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/11) | UI-21 | The QR page shows "Resource ID: 2" instead of the resource name ("Study Room B"). Users do not know resource IDs. | Observation / cosmetic | Closed – fixed, retested in Iteration 3 (RT-11 Pass) |
| OBS-05 | [#15](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/15) | UI-24, UI-26–UI-29 | The staff check-in screen shows the same message for every failure ("Verification failed. Please check the QR code and selected resource."): too early, already checked in, own reservation, wrong room and invalid token. Staff cannot tell what to do (wait, ask the student, call another staff member). A generic message is required only for invalid and wrong-resource QR codes (Decision Report G19). | Observation / usability | Closed – fixed, retested in Iteration 3 (RT-15 Pass) |

## 12. Execution summary

| Area | Total | Pass | Fail | Blocked | Not run |
|---|---|---|---|---|---|
| Issue retests | 3 | 3 | 0 | 0 | 0 |
| Login and navigation | 6 | 6 | 0 | 0 | 0 |
| Reservation | 6 | 6 | 0 | 0 | 0 |
| My Reservations | 5 | 5 | 0 | 0 | 0 |
| QR display | 3 | 3 | 0 | 0 | 0 |
| Staff check-in [D] | 7 | 6 | 0 | 0 | 1 (UI-30, optional) |
| No-show [D] | 2 | 1 | 0 | 0 | 0 (UI-32 covered by developer tests) |
| Admin | 14 | 14 | 0 | 0 | 0 |
| Shared | 4 | 4 | 0 | 0 | 0 |
| **Total** | **50** | **48** | **0** | **0** | **1** (+1 covered by developer tests) |

---

*Prepared by Batuhan (QA). Draft written with AI assistance (Claude); test cases reviewed and executed by Batuhan.*
