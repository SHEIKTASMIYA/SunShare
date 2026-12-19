"""Weather-based solar generation prediction endpoint (Model 3)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.api.dependencies import verify_internal_api_key
from app.schemas import GenerationPredictRequest, GenerationPredictResponse

router = APIRouter(
    prefix="/ml/generation",
    tags=["generation"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/predict", response_model=GenerationPredictResponse)
def predict_generation(
    payload: GenerationPredictRequest, request: Request
) -> GenerationPredictResponse:
    service = request.app.state.generation_service
    try:
        return service.predict(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc
