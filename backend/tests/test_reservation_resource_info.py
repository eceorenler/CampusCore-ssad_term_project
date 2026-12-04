"""Reservation responses include the resource name and location (issues #11 and #12).

Agreed in the team chat (Esma's proposal, approved by Ece for Iteration 3): the frontend shows
which room a booking is for without a second request per booking.
"""

from tests.conftest import local
from tests.test_api import book

ROOM = {"resource_name": "Study Room A", "resource_location": "Library"}


def resource_fields(item):
    return {"resource_name": item["resource_name"], "resource_location": item["resource_location"]}


def test_create_response_includes_resource(login, db_data):
    r = book(login("student"), db_data["room"], local(10), local(11))
    assert r.status_code == 201, r.text
    assert resource_fields(r.json()) == ROOM


def test_my_list_and_detail_include_resource(login, db_data):
    student = login("student")
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]

    items = student.get("/reservations").json()["items"]
    assert resource_fields(items[0]) == ROOM
    assert resource_fields(student.get(f"/reservations/{rid}").json()) == ROOM


def test_admin_list_includes_resource(login, db_data):
    book(login("student"), db_data["room"], local(10), local(11))
    items = login("admin").get("/admin/reservations").json()["items"]
    assert resource_fields(items[0]) == ROOM


def test_missing_location_is_null(login, db_data):
    admin, student = login("admin"), login("student")
    lab = admin.post("/admin/resources", json={
        "name": "Lab Without Location", "type": "LAB", "opens_at": "08:00:00", "closes_at": "22:00:00"}).json()["id"]
    r = book(student, lab, local(10), local(11))
    assert r.json()["resource_name"] == "Lab Without Location"
    assert r.json()["resource_location"] is None


def test_deactivated_resource_still_named_in_history(login, db_data):
    student, admin = login("student"), login("admin")
    rid = book(student, db_data["room"], local(10), local(11)).json()["id"]
    assert admin.post(f"/admin/resources/{db_data['room']}/deactivate").status_code == 200

    assert resource_fields(student.get(f"/reservations/{rid}").json()) == ROOM
    assert resource_fields(student.get("/reservations").json()["items"][0]) == ROOM
