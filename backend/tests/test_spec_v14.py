"""Spec v1.4 changes (section 10, new acceptance rows) implemented in Iteration 3.

- ADMIN cancellation -> 403; non-owner STUDENT/STAFF -> 404
- unknown JSON body fields -> 422 VALIDATION_ERROR
- unknown and wrong-resource QR -> identical 400 INVALID_QR response
- inactive resource availability -> 404 for STUDENT/STAFF; ADMIN gets RESOURCE_INACTIVE
- wrong role and missing CSRF together -> 403 FORBIDDEN (role is checked first)
- promotion to ADMIN cancels future CONFIRMED reservations and revokes sessions atomically
- Swagger / ReDoc / OpenAPI disabled in production
"""

import os
import subprocess
import sys

from fastapi.testclient import TestClient

from app.main import app
from tests.conftest import PASSWORD, local
from tests.test_api import book, error_code, qr_of, verify


# ---------- ADMIN cancellation ----------

def test_admin_cancel_is_403_and_non_owner_cancel_is_404(login, db_data):
    student, other, admin = login("student"), login("student2"), login("admin")
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]

    r = admin.post(f"/reservations/{rid}/cancel")
    assert r.status_code == 403 and error_code(r) == "FORBIDDEN"

    r = other.post(f"/reservations/{rid}/cancel")
    assert r.status_code == 404 and error_code(r) == "NOT_FOUND"

    assert student.get(f"/reservations/{rid}").json()["status"] == "CONFIRMED"


# ---------- unknown fields ----------

def test_unknown_json_fields_are_rejected_with_422(login, db_data):
    student, staff, admin = login("student"), login("staff"), login("admin")
    room = db_data["room"]

    anonymous = TestClient(app)
    r = anonymous.post("/api/v1/auth/login",
                       json={"email": "student@campus.test", "password": PASSWORD, "remember_me": True})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"

    r = student.post("/reservations", json={"resource_id": room, "start_time": local(10).isoformat(),
                                            "end_time": local(11).isoformat(), "user_id": db_data["student2"]})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"

    r = staff.post("/check-ins/verify", json={"qr_token": "x", "resource_id": room, "verified_by": 1})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"

    r = admin.post(f"/admin/resources/{room}/unavailability",
                   json={"starts_at": local(15).isoformat(), "ends_at": local(16).isoformat(), "notify": True})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"

    r = admin.patch(f"/admin/users/{db_data['student']}/role", json={"role": "STAFF", "reason": "x"})
    assert r.status_code == 422 and error_code(r) == "VALIDATION_ERROR"


# ---------- generic INVALID_QR ----------

def test_unknown_and_wrong_resource_qr_get_identical_response(login, db_data, fake_clock):
    student, staff, admin = login("student"), login("staff"), login("admin")
    other_room = admin.post("/admin/resources", json={
        "name": "Lab 2", "type": "LAB", "opens_at": "08:00:00", "closes_at": "22:00:00"}).json()["id"]
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]
    token = qr_of(student, rid)
    fake_clock.set(local(10, 5))

    unknown = verify(staff, "not-a-real-token", db_data["room"])
    wrong_resource = verify(staff, token, other_room)

    assert unknown.status_code == wrong_resource.status_code == 400
    assert unknown.json() == wrong_resource.json() == {
        "error": {"code": "INVALID_QR", "message": "QR code is not valid."}}
    assert student.get(f"/reservations/{rid}").json()["status"] == "CONFIRMED"


# ---------- inactive resource availability ----------

def test_inactive_resource_availability_404_for_users_and_reason_for_admin(login, db_data):
    student, staff, admin = login("student"), login("staff"), login("admin")
    room = db_data["room"]
    assert admin.post(f"/admin/resources/{room}/deactivate").status_code == 200
    params = {"start_time": local(10).isoformat(), "end_time": local(11).isoformat()}

    for user in (student, staff):
        r = user.get(f"/resources/{room}/availability", params=params)
        assert r.status_code == 404 and error_code(r) == "NOT_FOUND"

    r = admin.get(f"/resources/{room}/availability", params=params)
    assert r.status_code == 200
    assert r.json() == {"resource_id": room, "available": False, "reason": "RESOURCE_INACTIVE"}


# ---------- role is checked before CSRF ----------

def test_wrong_role_and_missing_csrf_returns_forbidden(login, db_data):
    student, admin = login("student"), login("admin")
    room = db_data["room"]

    r = admin.post("/reservations", csrf=False, json={
        "resource_id": room, "start_time": local(10).isoformat(), "end_time": local(11).isoformat()})
    assert r.status_code == 403 and error_code(r) == "FORBIDDEN"

    r = student.post("/check-ins/verify", csrf=False, json={"qr_token": "x", "resource_id": room})
    assert r.status_code == 403 and error_code(r) == "FORBIDDEN"

    r = student.post("/admin/resources", csrf=False, json={
        "name": "X", "type": "LAB", "opens_at": "08:00:00", "closes_at": "22:00:00"})
    assert r.status_code == 403 and error_code(r) == "FORBIDDEN"

    # Right role, missing CSRF: still CSRF_FAILED.
    r = student.post("/reservations", csrf=False, json={
        "resource_id": room, "start_time": local(10).isoformat(), "end_time": local(11).isoformat()})
    assert r.status_code == 403 and error_code(r) == "CSRF_FAILED"


# ---------- promotion to ADMIN ----------

def test_promotion_to_admin_cancels_future_confirmed_bookings(login, db_data, fake_clock):
    student, admin = login("student"), login("admin")
    room = db_data["room"]
    started = book(student, room, local(8, 30), local(9, 30)).json()["id"]
    future = book(student, room, local(12), local(13)).json()["id"]
    fake_clock.set(local(8, 35))  # "started" is in its check-in window, "future" has not started

    r = admin.patch(f"/admin/users/{db_data['student']}/role", json={"role": "ADMIN"})
    assert r.status_code == 200 and r.json() == {"id": db_data["student"], "role": "ADMIN"}

    future_r = admin.get(f"/reservations/{future}").json()
    assert future_r["status"] == "CANCELLED" and future_r["cancellation_reason"] == "ROLE_CHANGE"
    # Already-started bookings stay unchanged (System Architect decision, 1 December 2026).
    assert admin.get(f"/reservations/{started}").json()["status"] == "CONFIRMED"
    # Sessions are revoked in the same transaction.
    assert student.get("/auth/me").status_code == 401


def test_promotion_to_staff_keeps_bookings(login, db_data):
    student, admin = login("student"), login("admin")
    rid = book(student, db_data["room"], local(12), local(13)).json()["id"]
    assert admin.patch(f"/admin/users/{db_data['student']}/role", json={"role": "STAFF"}).status_code == 200
    assert admin.get(f"/reservations/{rid}").json()["status"] == "CONFIRMED"


# ---------- API documentation ----------

def test_docs_available_in_development_and_redoc_disabled(db_data):
    client = TestClient(app)
    assert client.get("/api/v1/openapi.json").status_code == 200
    assert client.get("/redoc").status_code == 404


def test_docs_disabled_in_production():
    code = (
        "from app.main import app; "
        "assert app.docs_url is None and app.redoc_url is None and app.openapi_url is None, "
        "(app.docs_url, app.redoc_url, app.openapi_url)"
    )
    env = {**os.environ, "ENVIRONMENT": "production"}
    result = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
