# CampusCore – Test Summary Report (final)

| | |
|---|---|
| **Project** | CampusCore – Campus Resource Reservation and QR Check-in System (SWE307) |
| **Author** | Batuhan (QA / Test Engineer) |
| **Date** | 5 December 2026 |
| **Final build tested** | `main` `80ff5d6` (4 Dec 2026). Later commits on `main` change documentation only (spec v1.5 PDF, architecture diagrams, READMEs, test documents). |
| **Specification** | Backend Technical Specification v1.5 Final (4 Dec). v1.5 documents the same code (API version 1.4.0) as v1.4 and asks for independent QA execution (§12.6); the Iteration 3 results below are that execution. |
| **Report section** | 5.12 Implementation and Testing |

## 1. Documents

| Document | Content | Merged in |
|---|---|---|
| `doc/test-plan.md` | Test plan v1.2: scope, approach, environment, entry/exit criteria, defect management, schedule, security test mapping | PR #6 (v1.0), v1.1, this PR (v1.2) |
| `doc/test-cases-iteration-1.md` | Iteration 1: login, sessions, resources, availability (40 cases) | PR #6 |
| `doc/test-cases-iteration-2-ui.md` | Iteration 2 screens: reservations, QR, check-in, no-show, admin (50 cases) | PR #16 |
| `doc/test-cases-iteration-2-api.md` | Iteration 2 API and authorization tests through Swagger (61 cases) | PR #16, final statuses in this PR |
| `doc/test-cases-iteration-3.md` | Iteration 3: two-step QR check-in, spec v1.4 changes, issue retests, carried-over API tests, final regression (33 cases) | PR #21 |
| `backend/tests/test_qr13_race.py` | QR-13 automated test: no-show job vs. check-in race (3 tests) | PR #7 |
| `doc/test-summary-report.md` | This report | this PR |

## 2. Results per iteration

| Iteration | Build | Date | Total | Pass | Fail | Covered elsewhere | Not run |
|---|---|---|---|---|---|---|---|
| 1 – Login, resources, availability | `6426a5d`, `70e9606` | 29 Nov | 40 | 40 | 0 | 0 | 0 |
| 2 – UI | `a2dd904` | 1–2 Dec | 50 | 48 ¹ | 0 | 1 (UI-32, developer test) | 1 (UI-30, optional) |
| 2 – API (Swagger) | `70e9606` | 1 Dec | 61 | 21 | 0 | 18 (UI tests) | 22 → moved to Iteration 3 ² |
| 3 – Final | `80ff5d6` | 4 Dec | 33 | 33 | 0 | 0 | 0 |

¹ UI-38 passed but found DEF-01 (#12), since fixed.
² TC-API-11 (Blocked on 1 Dec) and 9 other cases were executed in Iteration 3 and passed; the remaining 12 are covered by developer tests that pass on the final build. Final status of all 61 API cases: 31 Pass, 18 covered by UI tests, 12 covered by developer tests.

**Automated tests:** backend developer suite on the final build: **68 passed** (DEV-01, 4 Dec), including the 3 QR-13 race tests written by QA. Earlier run on 1 Dec: 39 passed.

**Overall (each test case counted once, 174 cases):**

| Pass | Fail | Covered by UI tests | Covered by developer tests | Not run |
|---|---|---|---|---|
| 142 | 0 | 18 | 13 | 1 |

The 10 API cases re-executed in Iteration 3 are counted once, under Iteration 2 API.

**Exit criteria (test plan §6):** met. All planned cases were executed or covered; no open Critical, High or Medium defect; the end-to-end flow (book → QR → two-step staff check-in; admin resource and closure) and the final regression passed on `80ff5d6`.

## 3. Defects and observations

All were reported as GitHub Issues in the team repository.

| Issue | ID | Found in | Summary | Type / severity | Status | Retest |
|---|---|---|---|---|---|---|
| [#3](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/3) | OBS-01 | TC-L-01, TC-L-02 | Logged-in user's name and role not shown | Observation – usability | Closed | UI-01 Pass |
| [#4](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/4) | OBS-02 | TC-A-10–TC-A-12 | "Unavailable" message does not give the reason | Observation – usability | Closed | UI-02 Pass |
| [#5](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/5) | OBS-03 | TC-R-02 | Filter label "Meeting Room" singular | Observation – cosmetic | Closed | UI-03 Pass |
| [#11](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/11) | OBS-04 | UI-21 | QR page shows "Resource ID" instead of the name | Observation – cosmetic | Closed | RT-11 Pass |
| [#12](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/12) | DEF-01 | UI-38 | Booking for a deactivated resource shown as "Unknown Resource" | Bug – Medium | Closed | RT-12 Pass |
| [#15](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/15) | OBS-05 | UI-24, UI-26–UI-29 | Same error message for every check-in failure | Observation – usability | Closed | RT-15 Pass |
| [#19](https://github.com/eceorenler/CampusCore-ssad_term_project/issues/19) | DEF-02 | DEV-01 setup | README "Run locally" started a second API container | Bug – Low (documentation) | Closed | Retested 5 Dec on `75ec5a8` |

**Summary:** 7 issues (2 bugs, 5 observations); all 7 fixed, retested and closed. No defect was found in the final regression.

Behaviour that differed from the v1.4 contract before PR #9 (ADMIN cancel, unknown body fields, inactive-resource availability) was recorded as **Blocked**, not as defects (test plan §7), and passed after PR #9 (TC-API-11, 26, 35, 57).

## 4. Evidence (screenshots)

Folder per iteration: `doc/screenshots/iteration-1/` (36 files), `iteration-2/` (76), `iteration-3/` (38).

**Naming:** the file name is the test case ID, e.g. `UI-25.png` → UI-25, `IT3-10-a.png` → IT3-10. A suffix (`-a`, `-b`, `-1`, `-admin`) marks several screenshots for one test. Every test case lists its evidence files in the "Actual" column.

Exceptions:

| File | Belongs to |
|---|---|
| `iteration-1/A-xx.png` | TC-A-xx (availability), e.g. `A-13.png` → TC-A-13 |
| `iteration-2/pytest-full-suite-39-passed.png` | Developer suite, 1 Dec (39 passed) |
| `iteration-2/QR-13-run.png` | QR-13 automated test (3 passed) |
| `iteration-2/NO-SHOW-realtime-check.png` | Real-time no-show check (test plan §8) |
| `iteration-3/DEV-01.png` | Developer suite, 4 Dec (68 passed) |

Personal data was removed from screenshots; only demo accounts appear.

**Suggested screenshots for the report (one per key flow):** TC-L-01 (login), UI-12 (reservation), UI-21 (QR code), IT3-05 (preview with ID check), IT3-08 (check-in successful), IT3-10-a (preview expired), UI-31 (no-show), REG-05 (admin records), REG-06 (closure), DEV-01 (developer suite).

## 5. Known limitations

| Limitation | Reason | Mitigation |
|---|---|---|
| UI-30 (camera scan) not run | A laptop camera cannot scan a QR code shown on its own screen; optional | Token entered by hand; same API path |
| UI-32 (released time can be booked) not shown on screen | Executed with the wrong interval | Covered by developer tests |
| Exact time boundaries (start + 15 min, 2-minute preview expiry, 8-hour session) | Cannot be hit to the second by hand | Developer tests with a fixed clock; manual checks before/after the boundary (e.g. IT3-10 after about 2.5 minutes) |
| Concurrency (double booking, two staff scanning, no-show job vs. check-in) | Cannot be produced reliably by hand | Developer tests; QR-13 automated test with a mutation check |
| Inspection items QR-01–QR-04, QR-14, QR-20 (token storage, encryption, logs) | Not recorded as separate test cases | Covered by developer tests and the System Architect's static review (spec v1.5 §12.4) |
| Local environment only | Windows 11, Google Chrome, local Docker database | Production settings (HTTPS, Swagger disabled, secrets) not tested; spec v1.5 §12 lists them as required before real use |
| No load or performance testing | Out of scope (test plan §3) | – |
| Some carried-over API cases covered by developer tests, not by hand | Time before the code freeze | Test names listed in `test-cases-iteration-3.md` §5; suite passed on the final build |
| Iteration 3 time-dependent tests run in the evening | Opening hours end at 22:00 | Admin temporarily extended Study Room A/B closing time to 23:59, restored to 22:00 afterwards |

---

*Prepared by Batuhan (QA). Draft written with AI assistance (Claude); results reviewed and executed by Batuhan.*
