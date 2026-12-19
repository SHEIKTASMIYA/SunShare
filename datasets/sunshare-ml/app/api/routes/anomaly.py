"""Anomaly detection endpoints (Model 1)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.api.dependencies import verify_internal_api_key
from app.schemas import (
    AnomalyDetectRequest,
    AnomalyDetectResponse,
    IntervalAnomalyDetectRequest,
)

router = APIRouter(
    prefix="/ml/anomaly",
    tags=["anomaly"],
    dependencies=[Depends(verify_internal_api_key)],
)


@router.post("/detect", response_model=AnomalyDetectResponse)
def detect_monthly_anomaly(
    payload: AnomalyDetectRequest, request: Request
) -> AnomalyDetectResponse:
    service = request.app.state.anomaly_service
    try:
        return service.detect_monthly(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc


@router.post("/detect-interval-research", response_model=AnomalyDetectResponse)
def detect_interval_research(
    payload: IntervalAnomalyDetectRequest, request: Request
) -> AnomalyDetectResponse:
    """Research-only endpoint for normalized 30-min intervals matching smart_meter_data.csv."""
    service = request.app.state.anomaly_service
    try:
        return service.detect_interval_research(payload)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Anomaly research model artifact is currently unavailable.",
        ) from exc
