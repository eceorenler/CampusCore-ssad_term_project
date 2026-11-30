"""QR-13: no-show job vs. concurrent check-in -> exactly one final status.

Spec v1.4 sections 8 and 10: "No-show job and check-in race -> only one consistent final status".
Test design: Y3 QR Security Analysis (QR-13) and QR-13 Test Draft v0.2 (security workstream).

The tests share one fake clock (conftest.FakeClock). With a single clock the two sides can never
both be eligible, so the no-show job gets its own clock, one second after the check-in clock.
This reproduces production, where the two sides read the time at slightly different moments.
"""

import threading
from datetime import timedelta
from types import SimpleNamespace

from sqlalchemy import text

from app.db.session import engine
from app.jobs import no_show
from app.modules.check_ins import service as check_in_service
from tests.conftest import local
from tests.test_api import book, error_code, qr_of, verify

GRACE = timedelta(minutes=15)
# 5-minute slots keep all 50 rounds within 08:15-12:35, i.e. inside the fixed 8-hour session
# lifetime of the clients that log in at 08:00 (R11). With 15-minute slots the last rounds would
# run after 16:00 and every request would get 401 UNAUTHENTICATED.
SLOT = timedelta(minutes=5)
ROUNDS = 50


def set_job_clock(monkeypatch, when):
    """Give only the no-show job its own 'now'; check-in keeps using fake_clock."""
    monkeypatch.setattr(no_show, "clock", SimpleNamespace(utcnow=lambda: when))


def check_in_rows(reservation_id):
    with engine.connect() as conn:
        return conn.execute(
            text("SELECT count(*) FROM check_ins WHERE reservation_id = :r"), {"r": reservation_id}
        ).scalar_one()


def test_qr13a_job_first_then_scan_is_rejected(login, db_data, fake_clock, monkeypatch):
    """Deterministic order: the job marks NO_SHOW first, the scan afterwards is refused."""
    student, staff = login("student"), login("staff")
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]
    token = qr_of(student, rid)

    fake_clock.set(local(10, 15))                                    # scan: last allowed moment
    set_job_clock(monkeypatch, local(10, 15) + timedelta(seconds=1))  # job: one second later

    assert no_show.run_once() == [rid]
    r = verify(staff, token, db_data["room"])
    assert r.status_code == 409 and error_code(r) == "INVALID_STATUS"
    assert student.get(f"/reservations/{rid}").json()["status"] == "NO_SHOW"
    assert check_in_rows(rid) == 0


def test_qr13b_job_and_scan_in_parallel_exactly_one_wins(login, db_data, fake_clock, monkeypatch):
    """50 rounds: scan and job start together; each round must end in exactly one valid state."""
    student, staff = login("student"), login("staff")
    room = db_data["room"]

    slots = []  # booked at the fixture time 08:00, so every start is in the future
    for i in range(ROUNDS):
        start = local(8, 15) + i * SLOT
        r = book(student, room, start, start + SLOT)
        assert r.status_code == 201, r.text
        rid = r.json()["id"]
        slots.append((rid, start, qr_of(student, rid)))

    outcomes = {"CHECKED_IN": 0, "NO_SHOW": 0}
    for rid, start, token in slots:
        deadline = start + GRACE
        fake_clock.set(deadline)
        set_job_clock(monkeypatch, deadline + timedelta(seconds=1))

        barrier, result = threading.Barrier(2), {}

        def scan():
            barrier.wait()
            result["scan"] = verify(staff, token, room)

        def job():
            barrier.wait()
            result["job"] = no_show.run_once()

        threads = [threading.Thread(target=scan), threading.Thread(target=job)]
        for t in threads:
            t.start()
        for t in threads:
            t.join(timeout=10)
        assert not any(t.is_alive() for t in threads), f"reservation {rid}: possible deadlock"

        scan_r, job_ids = result["scan"], result["job"]
        status = student.get(f"/reservations/{rid}").json()["status"]
        rows = check_in_rows(rid)

        if status == "CHECKED_IN":  # outcome A: the scan won
            assert scan_r.status_code == 200, scan_r.text
            assert rid not in job_ids and rows == 1
        else:                       # outcome B: the job won
            assert status == "NO_SHOW", status
            assert scan_r.status_code == 409 and error_code(scan_r) == "INVALID_STATUS"
            assert rid in job_ids and rows == 0
        outcomes[status] += 1

    print(f"QR-13 outcomes over {ROUNDS} rounds: {outcomes}")
    assert sum(outcomes.values()) == ROUNDS


def test_qr13c_job_during_check_in_waits_for_the_row_lock(login, db_data, fake_clock, monkeypatch):
    """Forces the dangerous interleaving: the job runs while the check-in holds the reservation row.

    In QR-13b the job usually wins, because the scan first passes the HTTP, session and CSRF layers.
    Here the job is started at the exact moment verify() has read the reservation and asks for the
    current time. The row lock (SELECT ... FOR UPDATE) must make the job wait, so the check-in wins
    and the job then finds nothing to mark. Without the lock the job would mark NO_SHOW and the
    check-in would still be written: two contradicting results for one reservation.
    """
    student, staff = login("student"), login("staff")
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]
    token = qr_of(student, rid)

    deadline = local(10, 15)
    fake_clock.set(deadline)
    set_job_clock(monkeypatch, deadline + timedelta(seconds=1))

    job_result = {}
    job_thread = threading.Thread(target=lambda: job_result.setdefault("ids", no_show.run_once()))

    def utcnow_with_job_in_between():
        # verify() calls this after it has read (and locked) the reservation row.
        job_thread.start()
        job_thread.join(timeout=0.5)  # give the job time to attempt its UPDATE
        return deadline

    monkeypatch.setattr(check_in_service, "clock", SimpleNamespace(utcnow=utcnow_with_job_in_between))

    r = verify(staff, token, db_data["room"])
    job_thread.join(timeout=10)
    assert not job_thread.is_alive(), "no-show job did not finish: possible deadlock"

    assert r.status_code == 200, r.text
    assert job_result["ids"] == [], "job marked a reservation that was being checked in"
    assert student.get(f"/reservations/{rid}").json()["status"] == "CHECKED_IN"
    assert check_in_rows(rid) == 1
