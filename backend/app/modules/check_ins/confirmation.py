"""Confirmation tokens that bind a QR check-in confirmation to its preview.

Agreed design (System Architect, 1 December 2026; docs/qr-preview-proposal.md):

    token = "<reservation_id>.<expires_unix>.<hmac>"
    hmac  = HMAC-SHA256(server key, "reservation_id|staff_id|session_id|expires_unix")

The staff user and the login session are not inside the token; the server takes them from
the current session at confirmation and recomputes the HMAC. So a token only works for the
same STAFF member, in the same login session, for the same reservation, before it expires.
No database table is needed.
"""

from datetime import UTC, datetime, timedelta

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import check_in_confirmation_mac, constant_time_equals


def _invalid() -> AppError:
    return AppError(400, "INVALID_CONFIRMATION", "Check-in confirmation is not valid. Scan the QR code again.")


def _mac(reservation_id: int, staff_id: int, session_id: int, expires: int) -> str:
    return check_in_confirmation_mac(f"{reservation_id}|{staff_id}|{session_id}|{expires}")


def issue(reservation_id: int, staff_id: int, session_id: int, now: datetime) -> tuple[str, datetime]:
    """New confirmation token and its expiry time."""
    expires = int((now + timedelta(seconds=get_settings().check_in_preview_seconds)).timestamp())
    token = f"{reservation_id}.{expires}.{_mac(reservation_id, staff_id, session_id, expires)}"
    return token, datetime.fromtimestamp(expires, UTC)


def parse(token: str) -> tuple[int, int, str]:
    """(reservation_id, expires_unix, mac). Malformed -> 400 INVALID_CONFIRMATION."""
    parts = token.strip().split(".")
    if len(parts) != 3 or not parts[0].isdigit() or not parts[1].isdigit() or len(parts[2]) != 64:
        raise _invalid()
    return int(parts[0]), int(parts[1]), parts[2]


def check(claim: tuple[int, int, str], reservation_id: int, staff_id: int, session_id: int, now: datetime) -> None:
    """Token must belong to this reservation, this STAFF user and this session, and not be expired."""
    claimed_reservation, expires, mac = claim
    if claimed_reservation != reservation_id or not constant_time_equals(
        mac, _mac(reservation_id, staff_id, session_id, expires)
    ):
        raise _invalid()
    if now.timestamp() > expires:
        raise AppError(409, "PREVIEW_EXPIRED", "The check-in preview has expired. Scan the QR code again.")
