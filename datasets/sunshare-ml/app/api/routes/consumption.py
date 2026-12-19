"""Monthly consumption prediction endpoint (Model 2)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.api.dependencies import verify_internal_api_key
from app.schemas import ConsumptionPredictRequest, ConsumptionPredictResponse

router = APIRouter(
    prefix="/ml/consumption",
    tags=["consumption"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/predict", response_model=ConsumptionPredictResponse)
def predict_consumption(
    payload: ConsumptionPredictRequest, request: Request
) -> ConsumptionPredictResponse:
    service = request.app.state.consumption_service
    try:
        return service.predict(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc
