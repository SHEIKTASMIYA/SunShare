"""Hybrid energy-saving recommendations endpoint (Model 4)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.api.dependencies import verify_internal_api_key
from app.schemas import RecommendationsRequest, RecommendationsResponse

router = APIRouter(
    prefix="/ml/recommendations",
    tags=["recommendations"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/generate", response_model=RecommendationsResponse)
def generate_recommendations(
    payload: RecommendationsRequest, request: Request
) -> RecommendationsResponse:
    service = request.app.state.recommendation_service
    return service.generate(payload)
