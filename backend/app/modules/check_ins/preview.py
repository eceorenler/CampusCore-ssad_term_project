"""QR preview, step 1 of the two-step check-in (spec v1.4, POST /check-ins/preview).

Runs every check of the confirmation step but records nothing: STAFF sees the holder name,
compares it with the physical ID and only then confirms. A mismatch or an abandoned preview
leaves the reservation unchanged. (A QR shown after the grace period is still marked NO_SHOW,
exactly as the confirmation step and the no-show job would do.)
"""

from datetime import datetime

from sqlalchemy.orm import Session

from app.core import clock
from app.db.models import Reservation, User
from app.modules.check_ins import confirmation
from app.modules.check_ins.service import check_eligible, find_by_qr


def preview(db: Session, staff: User, session_id: int, qr_token: str,
            resource_id: int) -> tuple[Reservation, User, str, datetime]:
    """(reservation, holder, confirmation_token, expires_at). Read-only: no row lock, no write."""
    reservation = find_by_qr(db, qr_token, resource_id, lock=False)
    now = clock.utcnow()
    check_eligible(db, reservation, staff, now)
    holder = db.get(User, reservation.user_id)
    token, expires_at = confirmation.issue(reservation.id, staff.id, session_id, now)
    return reservation, holder, token, expires_at
