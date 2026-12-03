"""Staff-verified QR check-in, confirmation step (spec R5, R6; v1.4 two-step check-in).

Step 1, POST /check-ins/preview (see preview.py): checks everything, changes nothing, returns
the holder name and a confirmation token. Step 2, POST /check-ins/verify (below): after the STAFF
member has compared the name with the physical ID, re-checks everything under a row lock and
records the check-in.
"""

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core import clock
from app.core.errors import AppError
from app.core.security import sha256_hex
from app.db.models import CheckIn, Reservation, ReservationStatus, User
from app.modules.check_ins import confirmation
from app.modules.reservations.rules import GRACE


def invalid_qr() -> AppError:
    # Spec v1.4: unknown and wrong-resource QR codes get the identical response, so the
    # response does not reveal whether a token exists for some other resource.
    return AppError(400, "INVALID_QR", "QR code is not valid.")


def find_by_qr(db: Session, qr_token: str, resource_id: int, lock: bool) -> Reservation:
    """The reservation for this QR at this resource, or 400 INVALID_QR."""
    query = select(Reservation).where(Reservation.qr_token_hash == sha256_hex(qr_token.strip()))
    if lock:
        query = query.with_for_update()
    reservation = db.scalar(query)
    if reservation is None or reservation.resource_id != resource_id:
        raise invalid_qr()
    return reservation


def check_eligible(db: Session, reservation: Reservation, staff: User, now) -> None:
    """Decision-table order shared by preview and confirmation: not own reservation,
    status CONFIRMED, start <= now <= start + 15 min (inclusive).

    A QR shown after the grace period is a no-show (R7): the reservation is marked NO_SHOW,
    as the no-show job would do, and the scan is rejected (spec section 10).
    """
    if reservation.user_id == staff.id:
        raise AppError(409, "SELF_CHECK_IN_FORBIDDEN", "Staff cannot verify their own reservation.")
    if reservation.status != ReservationStatus.CONFIRMED.value:
        raise AppError(409, "INVALID_STATUS", f"Reservation is {reservation.status}; check-in is not possible.")
    if now < reservation.start_time:
        raise AppError(409, "CHECK_IN_WINDOW_CLOSED", "Check-in opens at the reservation start time.")
    if now > reservation.start_time + GRACE:
        db.execute(
            update(Reservation)
            .where(Reservation.id == reservation.id, Reservation.status == ReservationStatus.CONFIRMED.value)
            .values(status=ReservationStatus.NO_SHOW.value)
        )
        db.commit()
        raise AppError(409, "CHECK_IN_WINDOW_CLOSED", "The 15-minute check-in period has ended.")


def verify(db: Session, staff: User, session_id: int, qr_token: str, resource_id: int,
           confirmation_token: str) -> tuple[Reservation, CheckIn, User]:
    """Confirm a previewed check-in. All in one transaction, with the reservation row locked so a
    concurrent no-show update or a second confirmation cannot interleave (atomic revalidation).
    """
    try:
        claim = confirmation.parse(confirmation_token)
        reservation = find_by_qr(db, qr_token, resource_id, lock=True)

        now = clock.utcnow()  # read once, after the row lock is held
        confirmation.check(claim, reservation.id, staff.id, session_id, now)
        check_eligible(db, reservation, staff, now)

        check_in = CheckIn(reservation_id=reservation.id, verified_by=staff.id, checked_in_at=now)
        reservation.status = ReservationStatus.CHECKED_IN.value
        db.add(check_in)
        db.flush()
        holder = db.get(User, reservation.user_id)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "INVALID_STATUS", "This reservation is already checked in.") from exc
    except Exception:
        db.rollback()
        raise
    return reservation, check_in, holder
