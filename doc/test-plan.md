# CampusCore – Test Plan

| | |
|---|---|
| **Project** | CampusCore – Campus Resource Reservation and QR Check-in System (SWE307) |
| **Author** | Batuhan (QA / Test Engineer) |
| **Version** | 1.2 – 5 December 2026 (v1.1 – 1 December, v1.0 – 29 November 2026) |
| **Report section** | 5.12 Implementation and Testing |

## 1. Purpose

> **Changes in v1.2 (final):** execution results of Iterations 2 and 3 added (schedule, section 8); blocked security tests resolved after PRs #9, #10 and #14 (section 9); references updated to spec v1.5 Final; database started with `docker compose up -d db` (Issue #19); deliverables completed. Final results: `doc/test-summary-report.md`.
>
> **Changes in v1.1:** updated to Backend Technical Specification v1.4 Final and the System Architect's Security & Privacy Decision Report (30 Nov); new rule for approved but not yet implemented behaviour ("Blocked", section 7); security mapping updated to Y2 v0.3 and Y3 v0.2 (AZ-33–AZ-38, QR-16–QR-20); QR-13 completed (PR #7); developer test suite run (39/39); Register removed from scope.

This plan describes how CampusCore is tested: what is tested, how, in which environment, by whom and when. Its goal is to show, with evidence, that the application meets its requirements before the final submission on 8 December 2026.

## 2. References

| Document | Used for |
|---|---|
| Report sections 5.2, 5.4, 5.6 (FR-01–FR-14, NFR-01–NFR-08, BR-01–BR-12, UC-01–UC-06, decision tables 1–3) | Requirements and expected behaviour |
| Backend Technical Specification v1.4 Final (30 Nov; R1–R11, §5 endpoints, §6 error codes, §10 acceptance criteria, §12 security revision) and v1.5 Final (4 Dec) | API behaviour and error codes. Iteration 1 was executed against v1.3; v1.4 does not change any Iteration 1 expected result. v1.5 documents the same code (API 1.4.0) and changes no expected result. |
| Security & Privacy Decision Report (Orkun, 30 Nov) | Approved decisions: two-step QR check-in, no Register screen, revised error codes |
| Y1–Y5 security and privacy workstream (Yankı): Y2 v0.3, Y3 v0.2, QR-13 Test Draft v0.2 | Security test cases AZ-01–AZ-38 and QR-01–QR-20 |
| CampusCore Tur Planı (Ece, 23 Nov) | Iteration dates |

## 3. Scope

**In scope:** all functional requirements FR-01–FR-14; the testable non-functional requirements NFR-01 (usability, as observations), NFR-03 (security), NFR-04 and NFR-05 (data integrity and reliability), NFR-08 (privacy); the authorization and QR security cases from the security workstream.

**Out of scope:** items outside the project scope (SIS/SSO, payments, door hardware, external calendars), load and performance testing beyond a manual check of NFR-02, production deployment, and cross-browser testing beyond Google Chrome on Windows. The Register screen is removed from v1 (Decision Report, accounts: synthetic demo accounts only). The other planned extras (resource search, admin user-role screen) are tested only if they are in the FR list and the specification before 3 December; the admin user list endpoint (`GET /admin/users`) is part of spec v1.4 and is tested.

## 4. Test approach

### 4.1 Test levels

| Level | What | Who | How |
|---|---|---|---|
| Developer tests | Unit and integration tests in `backend/tests` (68 on the final build, including 3 QR-13 tests by QA; fixed test clock) | Sudem; QA for QR-13 | QA runs the full suite and records the result; spec §9 assigns developer tests to the Backend Developer |
| API tests | Backend endpoints, error codes and role rules | Batuhan | Manual, through Swagger (`/api/v1/docs`) |
| UI / end-to-end tests | Screens and complete user flows | Batuhan | Manual, in the browser, per iteration |
| Security tests | Authorization (AZ), QR check-in (QR), CSRF, sessions | Batuhan | Mostly manual through Swagger; see section 9 |
| Regression tests | Re-run of affected tests after each merged pull request; full key-flow run on the final build | Batuhan | Impact-based selection |

### 4.2 Test design techniques

- **Requirement-based testing:** every test case is traced to an FR, NFR, BR or spec rule.
- **Boundary value analysis:** limits such as 120 vs 121 minutes, opening and closing times, start + 15 minutes for check-in, touching reservations (half-open intervals).
- **Equivalence partitioning:** valid and invalid inputs, roles (STUDENT, STAFF, ADMIN), resource types.
- **Decision table testing:** decision tables 1–3 of section 5.6.9 (reservation validation, QR check-in, no-show).
- **Negative testing:** wrong credentials, invalid IDs, missing fields, unauthorized roles.
- **Usability review:** issues that break no rule are recorded as observations, not defects.

## 5. Test environment and data

| Item | Value |
|---|---|
| Machine | Windows 11, Google Chrome (incognito window for tests) |
| Database | PostgreSQL 16 in Docker (`docker compose up -d db`) |
| Backend | FastAPI, local (`uvicorn app.main:app --reload`), `http://127.0.0.1:8000` |
| Frontend | Angular dev server (`npm start`), `http://localhost:4200` |
| Build | The commit on `main` is recorded for every test run |
| Test data | Seed script: 5 demo accounts (`student`, `student2`, `staff`, `staff2`, `admin` `@campus.test`) and 5 resources |

**Data rule:** only the demo accounts and synthetic data are used. No real student or staff data is entered, in line with the KVKK guidance of the security workstream.

**Time-dependent tests:** the application uses the real clock. Reservations must start in the future and lie within opening hours, so check-in and no-show tests are run during opening hours (before 22:00), or an ADMIN temporarily widens a resource's opening hours on the local database. Sub-second boundaries (e.g. start + 15:00.001) cannot be tested by hand and are covered by the developer tests, which use a fixed test clock.

## 6. Entry and exit criteria

**Entry (per feature):** the feature is merged into `main`, runs locally by following the README, and its test cases are written.

**Exit (per iteration):** all planned test cases have been executed and recorded; no open Critical or High defect; open Medium and Low defects have an agreed decision.

**Exit (release, 6 December):** the end-to-end flow passes on the final build (student books, STAFF checks in with the QR, ADMIN adds a resource and a closure); the final regression run passes; results are written into report section 5.12.

## 7. Defect management

Defects and observations are reported as **GitHub Issues** in the team repository.

| Severity | Meaning |
|---|---|
| Critical | Main flow blocked, security breach or data loss; no workaround |
| High | A feature does not work; no reasonable workaround |
| Medium | A feature works incorrectly, but a workaround exists |
| Low | Minor problem with little effect on users |
| Cosmetic | Wording or appearance only |

**Labels:** `bug` for defects, `enhancement` for observations (no requirement violated; the team decides whether to change).

**Approved but not yet implemented behaviour:** some expected results come from the v1.4 contract and the Decision Report, but the code has not been changed yet (marked **[DR≠C]** in Y2 v0.3, e.g. ADMIN cancel → `403`, unknown body fields → `422`, inactive resource availability → `404`). Until the code freeze (5 Dec) these tests are recorded as **Blocked**, not Failed. If the code still differs after the freeze, the test is recorded as Failed and an Issue is opened, unless the team formally moves the change out of v1.

**Workflow:** QA opens the Issue with steps, actual result, expected result and evidence → the team assigns it → the developer fixes it in a pull request → QA retests on the merged build and records the result → the Issue is closed with a reference to the test case.

## 8. Schedule

| Period | Development (Tur Planı) | QA activities |
|---|---|---|
| Tur 1 – until 27 Nov | Login, resources | Iteration 1 test cases (40) – **executed 29 Nov, 40/40 passed**; observations OBS-01–OBS-03 reported as Issues #3–#5 |
| Tur 2 – 28 Nov–1 Dec | Reservations, QR check-in, no-show, admin | Test plan v1.0 (29 Nov) and v1.1 (1 Dec); **QR-13 written and run – PR #7, 3/3 passed**; **developer suite 39/39 passed** (Windows, 1 Dec); real-time no-show confirmed (reservation of 30 Nov 14:00 became `NO_SHOW`); API and authorization tests through Swagger; check-in and no-show tests during opening hours |
| 2 Dec | – | Security test mapping and Y5 review returned to Yankı |
| Tur 3 – 2–5 Dec | Integration and bug fixing; code freeze 5 Dec | **Iteration 2 UI executed 1–2 Dec: 48 passed, 1 covered, 1 optional not run**; Issues #11, #12, #15 reported. **Iteration 3 executed 4 Dec on `80ff5d6`: 33/33 passed** (two-step QR check-in, spec v1.4 changes, carried-over API tests, retests of #11, #12, #15, final regression); developer suite 68/68; Issue #19 reported, fixed and retested 5 Dec |
| 5–6 Dec | – | Final regression done on 4 Dec (REG-01–REG-08); test summary report and screenshots handed over for report section 5.12 |
| 7–8 Dec | Individual submission | – |

## 9. Security test mapping

The security workstream provided 32 authorization tests (AZ, Appendix Y2) and 15 QR tests (QR, Appendix Y3). Each is assigned a method:

**M** = manual test (Swagger or browser) · **D** = covered by an existing developer test in `backend/tests` (verified by running the suite) · **A** = new automated test needed · **I** = inspection of code, database or logs

### 9.1 Authorization tests (AZ)

| Tests | Method | Note |
|---|---|---|
| AZ-01, AZ-02, AZ-04–AZ-10, AZ-12–AZ-19, AZ-21–AZ-24, AZ-26–AZ-30 | M (Iteration 2, Swagger) | Several are also covered by developer tests (e.g. AZ-02, AZ-06, AZ-08, AZ-14, AZ-16, AZ-18, AZ-19, AZ-21, AZ-22, AZ-24, AZ-26) |
| AZ-11 (ADMIN cancel → 403), AZ-20 and AZ-25 (unknown body field → 422), AZ-32 (inactive availability → 404) | M – **Passed in Iteration 3** (was Blocked until PR #9) | TC-API-26, TC-API-57, TC-API-11, TC-API-35 |
| AZ-33–AZ-37 (QR preview) | M, D – **Passed** (PRs #10, #14) | `POST /check-ins/preview`: IT3-01–IT3-10 and AZ-47 by hand; preview binding AZ-39–AZ-46 in `tests/test_qr_preview.py` |
| AZ-38 (promotion to ADMIN cancels future bookings) | D – **Passed** (PR #9) | `test_promotion_to_admin_cancels_future_confirmed_bookings` (TC-API-48) |
| AZ-03 (8-hour session expiry) | D | `test_session_expires_after_exactly_8_hours`; waiting 8 hours by hand is not practical |
| AZ-31 (login from a foreign `Origin`) | D | `test_cross_site_origin_is_rejected`; Swagger cannot set a foreign `Origin` header |

### 9.2 QR check-in tests (QR)

| Test | Method | Note |
|---|---|---|
| QR-01 (token uniqueness and format) | I | `UNIQUE` constraint on `qr_token_hash`; sample tokens checked by hand |
| QR-02 (no plaintext token stored) | I | Database columns inspected |
| QR-03, QR-04 (altered ciphertext, wrong key) | M – optional | Need a database edit or a restart with another key; run if time allows |
| QR-05 (second scan) | M, D | `test_check_in_window_and_duplicates` |
| QR-06 (two STAFF scan in parallel) | A – optional | Parallel requests cannot be made reliably by hand |
| QR-07–QR-10 (window boundaries) | D, M | Exact boundaries by developer tests (fixed clock); manual check before start, at start and after 15 minutes |
| QR-11 | M | Wrong resource / self check-in order |
| QR-12 (`holder_name` only, no e-mail or ID) | M – **Passed** | Preview shows only the holder's name and times (IT3-05) |
| **QR-13** (no-show job vs check-in race) | **A – done (PR #7)** | `backend/tests/test_qr13_race.py`, based on Yankı's draft: QR-13a (job first), QR-13b (50 parallel rounds), QR-13c (job started while check-in holds the row lock). Mutation check: without the row lock QR-13c fails and QR-13b still passes, which is why QR-13c was added. Result on 1 Dec: 3/3 passed; QR-13b outcomes 0 CHECKED_IN / 50 NO_SHOW. To be adapted once confirmation requires a preview. |
| QR-14 (no secrets in logs) | I | Backend console output searched after the QR tests |
| QR-15 (`Cache-Control: no-store` on `GET /qr`, and on the preview) | M, I | Response header checked in Swagger |
| QR-16–QR-20 (two-step check-in: abandoned preview, confirm without preview, expired preview, preview used by another STAFF, preview logging) | M, D – QR-16–QR-19 **Passed**; QR-20 not run | Abandoned and cancelled preview: IT3-06, IT3-07, `test_abandoned_preview_still_becomes_no_show`; expired preview: IT3-10, `test_token_expires_after_two_minutes`; confirm without preview: `test_confirm_without_preview_token_is_rejected`; another STAFF's preview: `test_token_is_bound_to_the_same_staff_user`. QR-20 (preview logging) was not checked; see known limitations in `test-summary-report.md` |

## 10. Deliverables

| Deliverable | Location |
|---|---|
| Test plan (this document) | `doc/test-plan.md` |
| Test cases and results per iteration | `doc/test-cases-iteration-1.md`, `test-cases-iteration-2-ui.md`, `test-cases-iteration-2-api.md`, `test-cases-iteration-3.md` |
| Final results, defect list and known limitations | `doc/test-summary-report.md` |
| QR-13 automated test | `backend/tests/test_qr13_race.py` |
| Evidence (screenshots) | `doc/screenshots/iteration-1/`, `iteration-2/`, `iteration-3/` (file name = test case ID) |
| Defect and observation reports | GitHub Issues #3, #4, #5, #11, #12, #15, #19 (all closed) |
| Report section 5.12 (test part) | Final report |

## 11. Roles

| Member | Responsibility in testing |
|---|---|
| Batuhan (QA) | Test plan, test cases, execution, evidence, Issues, retests, report 5.12 (test part) |
| Sudem (Backend) | Developer tests, backend fixes, test environment support |
| Esma (Frontend) | Frontend fixes, UI screenshots for 5.12 |
| Yankı (Security) | Security test cases (AZ, QR), review of security results |
| Orkun (Architect) | Decisions where the spec and the code differ |
| Ece (PM) | Prioritising Issues, schedule, report integration |

## 12. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Iteration 2 screens arrive late | Less time for UI tests before the code freeze | Test the backend through Swagger first; prepare UI test cases from the wireframes |
| Expected results based on code, not the spec (`[C]` items in Y2) | A later spec decision may change the expected result | Mark these results as provisional; retest after Orkun's decisions |
| Time-dependent rules use the real clock | Check-in and no-show tests take real waiting time | Run them during opening hours; rely on developer tests for exact boundaries |
| Concurrency cannot be tested by hand | Race conditions could stay unnoticed | Developer tests for booking races; QR-13 automated test with a mutation check |
| Many backend changes before the freeze (v1.4: QR preview, error codes, strict body schemas, promotion rule) | Late changes can break tested behaviour | Impact-based regression after each merged PR; re-run of the developer suite; final regression on 6 Dec |
| QR preview contract not frozen | Preview tests may need rework | Keep AZ-33–AZ-37 and QR-16–QR-20 blocked; finalise once the endpoint is merged |
| One tester | Limited capacity in the last week | Impact-based regression instead of full re-runs |

---

*Prepared by Batuhan (QA). Draft written with AI assistance (Claude); reviewed by Batuhan.*
