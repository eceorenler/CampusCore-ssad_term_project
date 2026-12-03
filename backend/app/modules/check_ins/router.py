"""POST /check-ins/preview and POST /check-ins/verify (STAFF only), the two-step QR check-in."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.core.dependencies import CurrentAuth, DbSession, csrf_protect, require_roles
from app.db.models import Role, User
from app.modules.check_ins import preview as preview_step
from app.modules.check_ins import service
from app.modules.check_ins.schemas import PreviewRequest, PreviewResponse, VerifyRequest, VerifyResponse

router = APIRouter(prefix="/check-ins", tags=["check-ins"])

# The verifier identity comes from the session, never from the request body.
# Shared dependency object: runs once, and before the CSRF check (spec v1.4 section 10).
_staff = require_roles(Role.STAFF)
Staff = Annotated[User, Depends(_staff)]
write = [Depends(_staff), Depends(csrf_protect)]


@router.post("/preview", response_model=PreviewResponse, dependencies=write)
def preview_check_in(body: PreviewRequest, staff: Staff, ctx: CurrentAuth, db: DbSession, response: Response):
    reservation, holder, token, expires_at = preview_step.preview(
        db, staff, ctx.session.id, body.qr_token, body.resource_id)
    response.headers["Cache-Control"] = "no-store"  # holder name and token must not be cached
    return PreviewResponse(reservation_id=reservation.id, resource_id=reservation.resource_id,
                           holder_name=holder.full_name, start_time=reservation.start_time,
                           end_time=reservation.end_time, confirmation_token=token, expires_at=expires_at)


@router.post("/verify", response_model=VerifyResponse, dependencies=write)
def verify_check_in(body: VerifyRequest, staff: Staff, ctx: CurrentAuth, db: DbSession, response: Response):
    reservation, check_in, holder = service.verify(
        db, staff, ctx.session.id, body.qr_token, body.resource_id, body.confirmation_token)
    response.headers["Cache-Control"] = "no-store"
    return VerifyResponse(reservation_id=reservation.id, status=reservation.status,
                          checked_in_at=check_in.checked_in_at, holder_name=holder.full_name)
