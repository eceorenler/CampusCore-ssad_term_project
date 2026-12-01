"""Two-step QR check-in (spec v1.4 sections 5 and 10; design in docs/qr-preview-proposal.md).

Acceptance rows covered:
- QR preview / mismatch / abandoned preview -> no state change; holder name only to eligible STAFF
- Confirmation replay or race with no-show -> at most one check-in; consistent terminal status
Plus the agreed binding: same STAFF user, same login session, same reservation, 2-minute expiry.
"""

from sqlalchemy import text

from app.db.session import engine
from app.jobs.no_show import run_once as run_no_show_job
from tests.conftest import local
from tests.test_api import book, error_code, preview, qr_of


def confirm(staff, token, resource_id, confirmation_token):
    return staff.post("/check-ins/verify", json={
        "qr_token": token, "resource_id": resource_id, "confirmation_token": confirmation_token})


def check_in_rows(reservation_id):
    with engine.connect() as conn:
        return conn.execute(text("SELECT count(*) FROM check_ins WHERE reservation_id = :r"),
                            {"r": reservation_id}).scalar_one()


def booked(login, db_data, fake_clock):
    """A student booking 10:00-11:00 and its QR; clock at 10:05 (inside the check-in window)."""
    student = login("student")
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]
    token = qr_of(student, rid)
    fake_clock.set(local(10, 5))
    return student, rid, token


# ---------- preview ----------

def test_preview_shows_holder_and_changes_nothing(login, db_data, fake_clock):
    student, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")

    r = preview(staff, token, db_data["room"])
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["reservation_id"] == rid and body["resource_id"] == db_data["room"]
    assert body["holder_name"] == "Test Student"
    assert body["start_time"] == "2030-01-10T10:00:00+03:00"
    assert body["expires_at"] == "2030-01-10T10:07:00+03:00"  # 2 minutes
    assert body["confirmation_token"]
    assert r.headers["cache-control"] == "no-store"

    # Abandoned or mismatched preview: nothing recorded.
    assert student.get(f"/reservations/{rid}").json()["status"] == "CONFIRMED"
    assert check_in_rows(rid) == 0


def test_abandoned_preview_still_becomes_no_show(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    assert preview(login("staff"), token, db_data["room"]).status_code == 200
    fake_clock.set(local(10, 16))
    assert run_no_show_job() == [rid]


def test_preview_is_staff_only_and_needs_csrf(login, db_data, fake_clock):
    student, _, token = booked(login, db_data, fake_clock)
    for user in (student, login("admin")):
        r = preview(user, token, db_data["room"])
        assert r.status_code == 403 and error_code(r) == "FORBIDDEN"  # no holder name leaked
    r = login("staff").post("/check-ins/preview", csrf=False, json={"qr_token": token, "resource_id": db_data["room"]})
    assert r.status_code == 403 and error_code(r) == "CSRF_FAILED"


def test_preview_rejects_unknown_fields(login, db_data, fake_clock):
    _, _, token = booked(login, db_data, fake_clock)
    r = login("staff").post("/check-ins/preview", json={"qr_token": token, "resource_id": db_data["room"], "x": 1})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"


# ---------- confirmation ----------

def test_confirm_after_preview_checks_in(login, db_data, fake_clock):
    student, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")
    p = preview(staff, token, db_data["room"]).json()

    r = confirm(staff, token, db_data["room"], p["confirmation_token"])
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "CHECKED_IN" and r.json()["holder_name"] == "Test Student"
    assert check_in_rows(rid) == 1


def test_confirm_without_preview_token_is_rejected(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")

    r = staff.post("/check-ins/verify", json={"qr_token": token, "resource_id": db_data["room"]})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"

    r = confirm(staff, token, db_data["room"], "not-a-token")
    assert r.status_code == 400 and error_code(r) == "INVALID_CONFIRMATION"
    assert check_in_rows(rid) == 0


def test_tampered_token_is_rejected(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")
    good = preview(staff, token, db_data["room"]).json()["confirmation_token"]
    rid_part, expires, mac = good.split(".")

    later = f"{rid_part}.{int(expires) + 3600}.{mac}"  # try to extend the expiry
    flipped = f"{rid_part}.{expires}.{'0' if mac[0] != '0' else '1'}{mac[1:]}"
    for bad in (later, flipped):
        r = confirm(staff, token, db_data["room"], bad)
        assert r.status_code == 400 and error_code(r) == "INVALID_CONFIRMATION"
    assert check_in_rows(rid) == 0


def test_token_is_bound_to_the_same_staff_user(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    p = preview(login("staff"), token, db_data["room"]).json()

    r = confirm(login("staff2"), token, db_data["room"], p["confirmation_token"])
    assert r.status_code == 400 and error_code(r) == "INVALID_CONFIRMATION"
    assert check_in_rows(rid) == 0


def test_token_is_bound_to_the_same_session(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    first_session = login("staff")
    p = preview(first_session, token, db_data["room"]).json()

    second_session = login("staff")  # same STAFF user, new login
    r = confirm(second_session, token, db_data["room"], p["confirmation_token"])
    assert r.status_code == 400 and error_code(r) == "INVALID_CONFIRMATION"
    assert check_in_rows(rid) == 0


def test_token_is_bound_to_the_same_reservation(login, db_data, fake_clock):
    student, staff = login("student"), login("staff")
    room = db_data["room"]
    a = book(student, room, local(10), local(11)).json()["id"]
    b = book(login("student2"), room, local(11), local(12)).json()["id"]
    token_a = qr_of(student, a)
    token_b = qr_of(login("student2"), b)
    fake_clock.set(local(10, 5))

    p = preview(staff, token_a, room).json()
    r = confirm(staff, token_b, room, p["confirmation_token"])  # token from A, QR of B
    assert r.status_code == 400 and error_code(r) == "INVALID_CONFIRMATION"
    assert check_in_rows(a) == check_in_rows(b) == 0


def test_token_expires_after_two_minutes(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")
    p = preview(staff, token, db_data["room"]).json()

    fake_clock.advance(seconds=121)  # 10:07:01, still inside the check-in window
    r = confirm(staff, token, db_data["room"], p["confirmation_token"])
    assert r.status_code == 409 and error_code(r) == "PREVIEW_EXPIRED"
    assert check_in_rows(rid) == 0

    # A fresh preview works.
    p2 = preview(staff, token, db_data["room"]).json()
    assert confirm(staff, token, db_data["room"], p2["confirmation_token"]).status_code == 200


def test_token_valid_at_exactly_two_minutes(login, db_data, fake_clock):
    _, _, token = booked(login, db_data, fake_clock)
    staff = login("staff")
    p = preview(staff, token, db_data["room"]).json()
    fake_clock.advance(seconds=120)
    assert confirm(staff, token, db_data["room"], p["confirmation_token"]).status_code == 200


def test_replayed_confirmation_creates_no_second_check_in(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")
    p = preview(staff, token, db_data["room"]).json()

    assert confirm(staff, token, db_data["room"], p["confirmation_token"]).status_code == 200
    r = confirm(staff, token, db_data["room"], p["confirmation_token"])
    assert r.status_code == 409 and error_code(r) == "INVALID_STATUS"
    assert check_in_rows(rid) == 1


def test_confirmation_rechecks_status_no_show_in_between(login, db_data, fake_clock):
    """Preview at the last allowed moment, the no-show job runs, then the confirmation arrives."""
    student, rid, token = booked(login, db_data, fake_clock)
    staff = login("staff")
    fake_clock.set(local(10, 15))
    p = preview(staff, token, db_data["room"]).json()

    fake_clock.advance(seconds=30)  # 10:15:30, grace period over
    assert run_no_show_job() == [rid]
    r = confirm(staff, token, db_data["room"], p["confirmation_token"])
    assert r.status_code == 409 and error_code(r) == "INVALID_STATUS"
    assert student.get(f"/reservations/{rid}").json()["status"] == "NO_SHOW"
    assert check_in_rows(rid) == 0


def test_confirm_with_wrong_resource_gets_generic_invalid_qr(login, db_data, fake_clock):
    _, rid, token = booked(login, db_data, fake_clock)
    staff, admin = login("staff"), login("admin")
    other = admin.post("/admin/resources", json={
        "name": "Lab 3", "type": "LAB", "opens_at": "08:00:00", "closes_at": "22:00:00"}).json()["id"]
    p = preview(staff, token, db_data["room"]).json()

    r = confirm(staff, token, other, p["confirmation_token"])
    assert r.status_code == 400
    assert r.json() == {"error": {"code": "INVALID_QR", "message": "QR code is not valid."}}
    assert check_in_rows(rid) == 0
