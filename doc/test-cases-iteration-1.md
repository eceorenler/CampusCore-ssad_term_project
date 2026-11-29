# CampusCore – Iteration 1 Test Cases

| | |
|---|---|
| **Project** | CampusCore – Campus Resource Reservation and QR Check-in System (SWE307) |
| **Scope** | Iteration 1 screens: Login, Resource List, Resource Details, Availability Check |
| **Tester** | Batuhan (QA / Test Engineer) |
| **Build under test** | `main` `6426a5d` (PR #1) for sections 4–7 and TC-A-01–TC-A-04; `main` `70e9606` (PR #2) for TC-A-05 onwards and the regression run in section 9. PR #2 did not change the availability code, so results from both builds are comparable. |
| **Requirement sources** | Report FR-01–FR-14, BR-01–BR-12; Backend Technical Specification v1.3 Final (R1–R11, §6 error codes) |
| **Status** | Executed on 29 Nov 2026 – 40 of 40 test cases passed; regression after PR #2 passed |

## 1. Test environment

| Item | Value |
|---|---|
| OS | Windows 11 |
| Browser | Google Chrome (version: ______ ) |
| Backend | Local, `uvicorn app.main:app --reload` on `http://127.0.0.1:8000` |
| Frontend | Local, `npm start` on `http://localhost:4200` |
| Database | PostgreSQL 16 in Docker (`docker compose up -d`), seeded with `python -m app.scripts.seed` |
| Config | `backend/.env` with `CORS_ORIGINS=["http://localhost:4200"]` (the default in `.env.example` since PR #2) |
| Execution date | 29 November 2026 |

## 2. Test data

All demo accounts use the password `Campus123!`.

| Account | Role |
|---|---|
| `student@campus.test` | STUDENT |
| `student2@campus.test` | STUDENT |
| `staff@campus.test` | STAFF |
| `staff2@campus.test` | STAFF |
| `admin@campus.test` | ADMIN |

| Resource | Type | Location | Capacity | Opening hours |
|---|---|---|---|---|
| Study Room A | Study Room | Library, Floor 1 | 6 | 08:00–22:00 |
| Study Room B | Study Room | Library, Floor 2 | 4 | 08:00–22:00 |
| Computer Lab 204 | Laboratory | Engineering Building, 2nd Floor | 30 | 09:00–18:00 |
| Meeting Room M1 | Meeting Room | Main Building | 10 | 08:30–20:00 |
| Projector P-01 | Equipment | IT Desk | – (N/A) | 09:00–17:00 |

"Tomorrow" in the test cases means the day after the execution date. Times are local campus time (Europe/Istanbul).

## 3. Legend

**Status:** Pass · Fail · Blocked (could not be executed) · Not run
**Defect:** GitHub Issue number (e.g. `#3`) when a test fails
**Evidence:** screenshot files are stored in `doc/screenshots/iteration-1/`

---

## 4. Login (FR-01, NFR-03)

| ID | Requirement | Title | Preconditions | Steps | Expected result | Actual result | Status | Defect |
|---|---|---|---|---|---|---|---|---|
| TC-L-01 | FR-01 | Student logs in with valid credentials | Logged out | 1. Open `http://localhost:4200/login`<br>2. Email: `student@campus.test`<br>3. Password: `Campus123!`<br>4. Click **Log In** | Redirected to `/resources`. "Find Your Space" page with the resource list and a **Logout** button is shown. | Redirected to `/resources`; resource list and Logout button shown. Evidence: TC-L-01.png | Pass | – |
| TC-L-02 | FR-01 | Staff logs in with valid credentials | Logged out | Same as TC-L-01 with `staff@campus.test` | Redirected to `/resources`; resource list shown. | Redirected to `/resources`; resource list shown. Evidence: TC-L-02.png | Pass | – |
| TC-L-03 | FR-01, R9 | Admin login in Iteration 1 | Logged out | Same as TC-L-01 with `admin@campus.test` | User stays on the login page with the message "Admin features will be available in Iteration 2." The admin session is closed (admin screens are planned for Iteration 2). | Stayed on `/login`; message "Admin features will be available in Iteration 2." Evidence: TC-L-03.png | Pass | – |
| TC-L-04 | FR-01 | Wrong password | Logged out | Email `student@campus.test`, password `Wrong123!`, click **Log In** | Message "Invalid email or password." User stays on the login page. | "Invalid email or password."; stayed on `/login`. Evidence: TC-L-04.png | Pass | – |
| TC-L-05 | FR-01, Spec §4 | Unknown email | Logged out | Email `nobody@campus.test`, password `Campus123!`, click **Log In** | Same message as TC-L-04 ("Invalid email or password."). The page must not reveal whether the email exists. | Same message as TC-L-04 ("Invalid email or password."). Evidence: TC-L-05.png | Pass | – |
| TC-L-06 | FR-01 | Email is case-insensitive | Logged out | Email `STUDENT@CAMPUS.TEST`, password `Campus123!`, click **Log In** | Login succeeds; redirected to `/resources`. | Login with `STUDENT@CAMPUS.TEST` succeeded; redirected to `/resources`. Evidence: TC-L-06.png (browser password prompt shows the uppercase email; personal account details redacted) | Pass | – |
| TC-L-07 | NFR-01 | Empty fields | Logged out | Leave both fields empty, click **Log In** | Messages "Please enter a valid email address." and "Password is required." No login happens. | "Please enter a valid email address." and "Password is required." shown; no login. Evidence: TC-L-07.png | Pass | – |
| TC-L-08 | NFR-01 | Invalid email format | Logged out | Email `student`, password `Campus123!`, click **Log In** | Message "Please enter a valid email address." No login happens. | "Please enter a valid email address." shown; no login. Evidence: TC-L-08.png | Pass | – |
| TC-L-09 | Spec §7 (throttling) | Too many failed login attempts | Logged out. Use an email that is not a demo account, so the demo accounts are not locked. | 1. Email `lockout@campus.test`, password `Wrong123!`<br>2. Click **Log In** 6 times | Attempts 1–5: "Invalid email or password." Attempt 6: "Too many login attempts. Please try again later." (Limit: 5 failures per IP and email in 15 minutes; the counter resets when the backend restarts.) | Attempts 1–5: "Invalid email or password."; attempt 6: "Too many login attempts. Please try again later." Evidence: TC-L-09.png | Pass | – |

## 5. Session and access control (FR-01, NFR-03, R11)

| ID | Requirement | Title | Preconditions | Steps | Expected result | Actual result | Status | Defect |
|---|---|---|---|---|---|---|---|---|
| TC-S-01 | NFR-03 | Protected page without login | Logged out | Open `http://localhost:4200/resources` directly | Redirected to `/login`; no resource data shown. | Redirected to `/login`; no resource data shown. | Pass | – |
| TC-S-02 | R11 | Session survives a page refresh | Logged in as student, on `/resources` | Press **F5** | User stays logged in; resource list is shown again. | Still logged in after F5; resource list shown again. | Pass | – |
| TC-S-03 | FR-01 | Login page while logged in | Logged in as student | Open `http://localhost:4200/login` | Redirected to `/resources`. | Redirected back to `/resources`. | Pass | – |
| TC-S-04 | R11 | Logout | Logged in as student | Click **Logout** | Redirected to `/login`. | Redirected to `/login`. | Pass | – |
| TC-S-05 | R11 | Protected page after logout | TC-S-04 just executed | 1. Open `http://localhost:4200/resources`<br>2. Also try the browser **Back** button | Redirected to `/login`; resource data is not shown (the session is revoked). | `/resources` and the browser Back button both ended on `/login`; no resource data shown. | Pass | – |
| TC-S-06 | – | Unknown URL | Logged out | Open `http://localhost:4200/abc` | Redirected to `/login`. | Redirected to `/login`. | Pass | – |
| TC-S-07 | R11, NFR-03 | Session ended in another tab (added for PR #2) | Logged in as student; the app is open in **two tabs** of the same browser window | 1. In tab 2, click **Logout**<br>2. In tab 1 (still showing the resource list), click **View Details** on any resource | Tab 1 is redirected to `/login` because the session is no longer valid (new 401 handling in PR #2). No resource data is shown. | After **Logout** in tab 2, clicking **View Details** in tab 1 redirected tab 1 to `/login`; no resource data shown. Evidence: tester observation (no screenshot; a short screen recording is recommended for this test). | Pass | – |

## 6. Resource list (FR-02)

| ID | Requirement | Title | Preconditions | Steps | Expected result | Actual result | Status | Defect |
|---|---|---|---|---|---|---|---|---|
| TC-R-01 | FR-02 | All active resources are listed | Logged in as student | Look at the list with the **All** filter | 5 resource cards: Computer Lab 204, Meeting Room M1, Projector P-01, Study Room A, Study Room B. Each card shows name, type, location and capacity, matching the test data table. Projector shows "Capacity: N/A". | 5 cards listed (Computer Lab 204, Meeting Room M1, Projector P-01, Study Room A, Study Room B) with type, location and capacity; Projector shows "Capacity: N/A". Evidence: TC-R-01.png | Pass | – |
| TC-R-02 | FR-02 | Category filters | Logged in as student | Click each filter in turn: **Study Rooms**, **Laboratories**, **Meeting Room**, **Equipment**, **All** | Study Rooms → Study Room A, Study Room B<br>Laboratories → Computer Lab 204<br>Meeting Room → Meeting Room M1<br>Equipment → Projector P-01<br>All → all 5 again. The active filter is highlighted. | Each filter shows the expected resources; active filter highlighted. Label inconsistency noted (see OBS-03). Evidence: TC-R-02.png, TC-R-02-1.png, TC-R-02-2.png, TC-R-02-3.png | Pass | OBS-03 |
| TC-R-03 | FR-02 | Same list for STAFF | Logged in as staff | Look at the list | Same 5 resources as TC-R-01. | Same 5 resources listed for `staff@campus.test`. | Pass | – |
| TC-R-04 | NFR-05 | Backend unavailable | Logged in as student, on `/resources` | 1. Stop the backend (**Ctrl+C** in the backend terminal)<br>2. Click **View Details** on any resource, then **Back to Resources**<br>3. Restart the backend afterwards | An error state is shown ("Unable to Load Resource(s)" with a "try again" message). The page does not crash or stay blank. | Details page: "Unable to Load Resource – Unable to load resource details. Please try again." List page: "Unable to Load Resources – Unable to load campus resources. Please try again." No crash or blank page; list loads again after restarting the backend. Evidence: TC-R-04-1.png, TC-R-04-2.png | Pass | – |

## 7. Resource details (FR-02, FR-03)

| ID | Requirement | Title | Preconditions | Steps | Expected result | Actual result | Status | Defect |
|---|---|---|---|---|---|---|---|---|
| TC-D-01 | FR-02, FR-03 | Details of a room | Logged in as student | Click **View Details** on Study Room A | Shows "Study Room A", "Study Room · Library, Floor 1 · Capacity: 6", description "Quiet study room", "Opening Hours: 08:00 – 22:00" and the **Check Availability** form. | "Study Room · Library, Floor 1 · Capacity: 6", "Quiet study room", "Opening Hours: 08:00 – 22:00" and the Check Availability form shown. Evidence: TC-D-01.png | Pass | – |
| TC-D-02 | FR-02, FR-03 | Details of equipment without capacity | Logged in as student | Click **View Details** on Projector P-01 | Shows "Equipment · IT Desk · Capacity: N/A", description "Portable projector with HDMI cable", "Opening Hours: 09:00 – 17:00". | "Equipment · IT Desk · Capacity: N/A", "Portable projector with HDMI cable", "Opening Hours: 09:00 – 17:00". Evidence: TC-D-02.png | Pass | – |
| TC-D-03 | Spec §4 (404) | Non-existent resource | Logged in as student | Open `http://localhost:4200/resources/999` | "Unable to Load Resource" with the message "Resource not found." and a **Back to Resources** link. | "Unable to Load Resource", "Resource not found." and a Back to Resources link. Evidence: TC-D-03.png | Pass | – |
| TC-D-04 | NFR-05 | Invalid resource ID in the URL | Logged in as student | Open `http://localhost:4200/resources/abc` | "Unable to Load Resource" with the message "Invalid resource ID." | "Unable to Load Resource", "Invalid resource ID." Evidence: TC-D-04.png | Pass | – |
| TC-D-05 | NFR-01 | Back navigation | On any details page | Click **← Back to Resources** | Returns to the resource list. | Returned to the resource list. | Pass | – |

## 8. Availability check (FR-03, FR-05, FR-13, BR-01, R1)

All tests in this section: logged in as `student@campus.test`, on the Study Room A details page unless stated otherwise. Fill in **Date**, **Start Time**, **End Time** and click **Check Availability**.

| ID | Requirement | Title | Input | Expected result | Actual result | Status | Defect |
|---|---|---|---|---|---|---|---|
| TC-A-01 | FR-03 | Free slot | Tomorrow, 10:00–11:00 | "This resource is available during the selected time." | "This resource is available during the selected time." Evidence: A-01.png | Pass | – |
| TC-A-02 | BR-01, R1 | Maximum duration (boundary) | Tomorrow, 10:00–12:00 (exactly 120 min) | Available | Available. Evidence: A-02.png | Pass | – |
| TC-A-03 | BR-01, R1 | Duration over the limit | Tomorrow, 10:00–12:01 (121 min) | "The selected interval cannot exceed 120 minutes." | "The selected interval cannot exceed 120 minutes." Evidence: A-03.png | Pass | – |
| TC-A-04 | R1 | End before start | Tomorrow, 11:00–10:00 | "End time must be after start time." | "End time must be after start time." Evidence: A-04.png | Pass | – |
| TC-A-05 | R1 | Zero duration | Tomorrow, 10:00–10:00 | "End time must be after start time." | "End time must be after start time." Evidence: A-05.png | Pass | – |
| TC-A-06 | R1 | Start in the past | Yesterday, 10:00–11:00 | "Please select a valid future date and time." | "Please select a valid future date and time." (date 28.11.2026) Evidence: A-06.png | Pass | – |
| TC-A-07 | NFR-01 | Missing fields | Date only, no times | "Please complete all fields." | "Please complete all fields."; empty time fields highlighted in red. Evidence: A-07.png | Pass | – |
| TC-A-08 | FR-13, BR-09 | Opening time (boundary) | Tomorrow, 08:00–09:00 | Available (a booking may start exactly at opening time) | Available. Evidence: A-08.png | Pass | – |
| TC-A-09 | FR-13, BR-09 | Closing time (boundary) | Tomorrow, 21:00–22:00 | Available (a booking may end exactly at closing time) | Available. Evidence: A-09.png | Pass | – |
| TC-A-10 | FR-13, BR-09 | Before opening | Tomorrow, 07:30–08:30 | "This resource is unavailable during the selected time." | "This resource is unavailable during the selected time." (see OBS-02) Evidence: A-10.png | Pass | OBS-02 |
| TC-A-11 | FR-13, BR-09 | After closing | Tomorrow, 21:30–22:30 | Unavailable | Unavailable (see OBS-02). Evidence: A-11.png | Pass | OBS-02 |
| TC-A-12 | FR-13 | Resource-specific hours | **Projector P-01**, tomorrow, 16:30–17:30 (closes 17:00) | Unavailable | Unavailable on Projector P-01 (see OBS-02). Evidence: A-12.png | Pass | OBS-02 |
| TC-A-13 | FR-05, BR-04 | Overlap with an existing booking | Precondition: `student2` has a reservation for Study Room A tomorrow 14:00–15:00 (create it via Swagger, see Appendix A). Input: tomorrow, 14:30–15:30 | Unavailable | Precondition created via Swagger as `student2` (201, `CONFIRMED`, Study Room A 30.11.2026 14:00–15:00). Input 14:30–15:30: "This resource is unavailable during the selected time." Evidence: A-13-precondition.png (Swagger, 201 CONFIRMED, reservation id 1), A-13.png | Pass | – |
| TC-A-14 | FR-05, Spec §2 (half-open) | Booking that starts when another ends | Same precondition as TC-A-13. Input: tomorrow, 15:00–16:00 | Available | Input 15:00–16:00: "This resource is available during the selected time." Evidence: A-14.png | Pass | – |
| TC-A-15 | FR-05, Spec §2 (half-open) | Booking that ends when another starts | Same precondition as TC-A-13. Input: tomorrow, 13:00–14:00 | Available | Input 13:00–14:00: "This resource is available during the selected time." Evidence: A-15.png | Pass | – |

---

## 9. Regression after PR #2 (build `70e9606`)

PR #2 ("address iteration 1 review feedback", merged 29 Nov 21:20) did not change the screens. It changed: the CSRF header is now added by an HTTP interceptor (affects logout), a new interceptor redirects to `/login` when the session is no longer valid (401), and `CORS_ORIGINS` in `backend/.env.example` and the README now use port 4200. Only the tests that touch these parts are re-run, plus a short smoke test.

| Test | Reason | Result | Status |
|---|---|---|---|
| TC-L-01 | Smoke test: login still works | Login succeeded; redirected to `/resources`. | Pass |
| TC-R-01 | Smoke test: resource list still loads | 5 resources listed. | Pass |
| TC-D-01 | Smoke test: details page still loads | Study Room A details and opening hours shown. | Pass |
| TC-S-02 | Session restore on refresh (`app.ts` changed) | Still logged in after F5. | Pass |
| TC-S-04 | Logout now gets its CSRF header from the interceptor | Logout succeeded; redirected to `/login`. | Pass |
| TC-S-05 | Protected page after logout | `/resources` and the Back button both ended on `/login`. | Pass |
| TC-S-07 | New behaviour: redirect to `/login` on 401 | After logout in tab 2, tab 1 was redirected to `/login`. | Pass |
| Setup documentation | `.env.example` and README updated in PR #2 | `CORS_ORIGINS=["http://localhost:4200"]` in `.env.example`; README has a "Frontend CORS Configuration" section (verified by inspection). | Pass |

## 10. Defects found

No functional defects were found in Iteration 1. All test cases passed; the findings below are recorded as observations.

## 11. Observations (not defects)

Findings that do not break a requirement but are worth reporting to the team.

| ID | GitHub Issue | Found in | Observation | Suggestion |
|---|---|---|---|---|
| OBS-01 | [#3](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/3) | TC-L-01, TC-L-02 | After login, the screen does not show who is logged in or with which role. The STUDENT and STAFF screens look identical, so a user cannot see which account is active (and a screenshot cannot prove it). | Show the user's name and role in the navigation bar (data is already returned by `/auth/me`). |
| OBS-02 | [#4](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/4) | TC-A-10, TC-A-11, TC-A-12 | When a time is unavailable, the message is always "This resource is unavailable during the selected time." It does not say why (outside opening hours, maintenance closure, already booked, inactive resource). The "available" and "unavailable" messages also use the same style, so they differ only by the prefix "un". Users who do not notice the opening hours may retry several times without understanding the reason. The backend already returns the reason (`reason`: `OUTSIDE_OPENING_HOURS`, `RESOURCE_CLOSED`, `RESERVATION_CONFLICT`, `RESOURCE_INACTIVE`), but the frontend does not show it. | Show a reason-specific message (e.g. "Outside opening hours (08:00–22:00)", "Already booked") and use a different colour for available vs unavailable. Related to NFR-01 (usability). |
| OBS-03 | [#5](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/5) | TC-R-02 | Category filter labels are inconsistent: "Study Rooms" and "Laboratories" are plural, but "Meeting Room" is singular. | Rename the button to "Meeting Rooms". |

## 12. Execution summary

| Area | Total | Pass | Fail | Blocked | Not run |
|---|---|---|---|---|---|
| Login | 9 | 9 | 0 | 0 | 0 |
| Session and access control | 7 | 7 | 0 | 0 | 0 |
| Resource list | 4 | 4 | 0 | 0 | 0 |
| Resource details | 5 | 5 | 0 | 0 | 0 |
| Availability check | 15 | 15 | 0 | 0 | 0 |
| **Total** | **40** | **40** | **0** | **0** | **0** |

---

## Appendix A – Creating the TC-A-13 reservation via Swagger

Iteration 1 has no reservation screen yet, so the booking is created directly through the API.

1. Open **`http://127.0.0.1:8000/api/v1/docs`**. Use `127.0.0.1`, not `localhost`: browsers share cookies by host name, so logging in on `localhost:8000` would replace the session of the app on `localhost:4200`.
2. Open **POST `/api/v1/auth/login`** → **Try it out**, enter the body below and click **Execute**:
   ```json
   { "email": "student2@campus.test", "password": "Campus123!" }
   ```
   The response (200) contains `csrf_token`. Copy its value.
3. Click **Authorize** (top right), paste the token into **X-CSRF-Token**, click **Authorize**, then **Close**. Leave any cookie field in that dialog empty; the browser already holds the session cookie.
4. Open **POST `/api/v1/reservations`** → **Try it out**, enter the body below (replace the date with tomorrow's date, and `resource_id` with Study Room A's ID, which is the number at the end of its details page URL, e.g. `/resources/1`) and click **Execute**:
   ```json
   {
     "resource_id": 1,
     "start_time": "YYYY-MM-DDT14:00:00+03:00",
     "end_time": "YYYY-MM-DDT15:00:00+03:00"
   }
   ```
   Expected response: **201**, `"status": "CONFIRMED"`.

---

*Prepared by Batuhan (QA). Draft written with AI assistance (Claude); test cases reviewed and executed by Batuhan.*
