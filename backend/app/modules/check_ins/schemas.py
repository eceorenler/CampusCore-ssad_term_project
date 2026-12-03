from pydantic import BaseModel, ConfigDict, Field

from app.core.api_types import ApiDateTime


class PreviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")  # spec v1.4: unknown fields -> 422

    qr_token: str = Field(min_length=1, max_length=200)
    # The resource the staff member is standing at; the QR must belong to it.
    resource_id: int


class PreviewResponse(BaseModel):
    """Minimum context for the identity check. Nothing has been recorded yet."""

    reservation_id: int
    resource_id: int
    # STAFF compares this with the student's physical ID card before confirming.
    holder_name: str
    start_time: ApiDateTime
    end_time: ApiDateTime
    # Send back to POST /check-ins/verify. Valid for this STAFF user and session only, for 2 minutes.
    confirmation_token: str
    expires_at: ApiDateTime


class VerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")  # spec v1.4: unknown fields -> 422

    qr_token: str = Field(min_length=1, max_length=200)
    resource_id: int
    confirmation_token: str = Field(min_length=1, max_length=200)


class VerifyResponse(BaseModel):
    reservation_id: int
    status: str
    checked_in_at: ApiDateTime
    holder_name: str
