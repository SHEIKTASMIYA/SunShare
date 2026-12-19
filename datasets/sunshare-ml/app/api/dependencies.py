"""FastAPI shared dependencies (internal service-to-service API key verification)."""

from __future__ import annotations

import hmac
from fastapi import Header, HTTPException, Request, status

from app.config import Settings


def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings


def verify_internal_api_key(
    request: Request,
    x_internal_api_key: str | None = Header(default=None, alias="X-Internal-API-Key"),
) -> None:
    """Enforce constant-time API key comparison when SUNSHARE_REQUIRE_API_KEY=true.

    Spring Boot must authenticate end users, verify ownership & APPROVED reading status,
    and include this internal header when calling the Python ML service.
    """
    settings: Settings = request.app.state.settings
    if not settings.require_api_key:
        return

    expected = settings.internal_api_key
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Internal API authentication is enabled but no key is configured.",
        )

    if not x_internal_api_key or not hmac.compare_digest(x_internal_api_key, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing internal service API key.",
        )
