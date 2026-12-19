"""Health and model status endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app import __version__
from app.api.dependencies import verify_internal_api_key
from app.schemas import HealthResponse, ModelsStatusResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(request: Request) -> HealthResponse:
    registry = request.app.state.registry
    return HealthResponse(
        status="ok",
        service="sunshare-ml",
        version=__version__,
        models_loaded={
            "anomaly": registry.anomaly.loaded,
            "consumption": registry.consumption.loaded,
            "generation": registry.generation.loaded,
            "recommendations": registry.recommendation_rules_loaded,
        },
    )


@router.get(
    "/ml/models/status",
    response_model=ModelsStatusResponse,
    dependencies=[Depends(verify_internal_api_key)],
)
def models_status(request: Request) -> ModelsStatusResponse:
    registry = request.app.state.registry
    return ModelsStatusResponse(**registry.summary())
