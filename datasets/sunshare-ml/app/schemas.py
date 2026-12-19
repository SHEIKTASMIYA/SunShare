"""Pydantic v2 request and response schemas for SunShare ML Service."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Health & Status
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "sunshare-ml"
    version: str
    models_loaded: dict[str, bool]


class ModelStatusItem(BaseModel):
    name: str
    loaded: bool
    model_version: str | None = None
    training_dataset: str | None = None
    training_date: str | None = None
    model_type: str | None = None
    live_inference_mode: str | None = None
    production_ready: bool = False
    error: str | None = None


class ModelsStatusResponse(BaseModel):
    models: dict[str, ModelStatusItem]


# ---------------------------------------------------------------------------
# Model 1 — Anomaly Detection
# ---------------------------------------------------------------------------

class AnomalyDetectRequest(BaseModel):
    """Monthly SunShare-compatible anomaly check payload.

    Weather fields are optional and NOT required for monthly checks.
    Only APPROVED historical readings should be sent by Spring Boot.
    """

    reporting_month: int = Field(..., ge=1, le=12, description="Month number 1–12")
    reporting_year: int = Field(..., ge=2000, le=2100, description="Four-digit year")
    generation_kwh: float | None = Field(
        default=None, ge=0, description="Monthly solar generation in kWh (if applicable)"
    )
    consumption_kwh: float | None = Field(
        default=None, ge=0, description="Monthly consumption in kWh (leave null if unavailable)"
    )
    installation_capacity_kw: float | None = Field(
        default=None, gt=0, description="Rated AC/DC installation capacity in kW"
    )
    historical_generation_kwh: list[float] = Field(
        default_factory=list,
        description="Chronological prior APPROVED monthly generation values (kWh)",
    )
    historical_consumption_kwh: list[float] = Field(
        default_factory=list,
        description="Chronological prior APPROVED monthly consumption values (kWh)",
    )
    reading_status: str | None = Field(
        default="PENDING_REVIEW",
        description="Informational status sent by Spring Boot (flagged readings are never auto-rejected)",
    )


class IntervalAnomalyDetectRequest(BaseModel):
    """Research-only endpoint payload matching normalized 30-min smart_meter_data.csv."""

    electricity_consumed: float = Field(..., ge=0.0, le=1.0)
    temperature: float = Field(..., ge=0.0, le=1.0)
    humidity: float = Field(..., ge=0.0, le=1.0)
    wind_speed: float = Field(..., ge=0.0, le=1.0)
    avg_past_consumption: float = Field(..., ge=0.0, le=1.0)
    hour_of_day: float = Field(default=12.0, ge=0.0, lt=24.0)


class AnomalyDetectResponse(BaseModel):
    anomaly: bool
    anomaly_score: float | None = Field(
        default=None, description="0.0 (normal) to 1.0 (highly anomalous)"
    )
    score_direction: str = "higher_means_more_anomalous"
    model_version: str
    model_mode: str
    requires_review: bool
    flags: list[str] = Field(default_factory=list)
    explanation: str


# ---------------------------------------------------------------------------
# Model 2 — Monthly Consumption Prediction
# ---------------------------------------------------------------------------

class ConsumptionPredictRequest(BaseModel):
    """Predict future monthly consumption (kWh) from approved historical readings."""

    target_month: int = Field(..., ge=1, le=12, description="Target forecast month 1–12")
    target_year: int = Field(..., ge=2000, le=2100, description="Target forecast year")
    historical_consumption_kwh: list[float] = Field(
        ...,
        description="Chronological prior APPROVED monthly consumption values (kWh), oldest to newest",
    )
    prev_year_same_month_kwh: float | None = Field(
        default=None,
        ge=0,
        description="Optional same-month consumption from previous year (kWh)",
    )

    @field_validator("historical_consumption_kwh")
    @classmethod
    def check_non_negative_history(cls, v: list[float]) -> list[float]:
        for item in v:
            if item < 0:
                raise ValueError("historical_consumption_kwh values must be non-negative.")
        return v


class ConsumptionPredictResponse(BaseModel):
    predicted_consumption_kwh: float | None
    prediction_period: str
    lower_bound_kwh: float | None = None
    upper_bound_kwh: float | None = None
    model_version: str
    model_mode: str
    fallback_used: bool
    input_history_months: int
    explanation: str


# ---------------------------------------------------------------------------
# Model 3 — Weather-Based Solar Generation Prediction
# ---------------------------------------------------------------------------

class GenerationPredictRequest(BaseModel):
    """Estimate monthly solar generation (kWh) for an installation."""

    target_month: int = Field(..., ge=1, le=12, description="Target forecast month 1–12")
    target_year: int = Field(..., ge=2000, le=2100, description="Target forecast year")
    installation_capacity_kw: float = Field(
        ..., gt=0, description="Installation rated solar capacity in kW"
    )
    daily_irradiation_kwh_m2: float | None = Field(
        default=None,
        ge=0,
        le=12.0,
        description="Expected mean daily solar irradiation in kWh/m^2/day (if available)",
    )
    ambient_temp_mean_c: float | None = Field(
        default=None, ge=-30.0, le=60.0, description="Expected mean ambient temperature (°C)"
    )
    ambient_temp_max_c: float | None = Field(
        default=None, ge=-30.0, le=65.0, description="Expected mean daily max temperature (°C)"
    )
    module_temp_mean_c: float | None = Field(
        default=None, ge=-30.0, le=90.0, description="Optional mean module temperature (°C)"
    )
    daylight_hours: float | None = Field(
        default=None, gt=0.0, le=24.0, description="Optional mean daylight hours per day"
    )
    weather_source: str = Field(
        default="not_provided",
        description="Origin of weather inputs, e.g. 'forecast_api', 'climatology', or 'not_provided'",
    )


class GenerationPredictResponse(BaseModel):
    predicted_generation_kwh: float
    predicted_daily_kwh: float
    prediction_period: str
    lower_bound_kwh: float | None = None
    upper_bound_kwh: float | None = None
    model_version: str
    model_mode: str
    fallback_used: bool
    weather_source: str
    explanation: str


# ---------------------------------------------------------------------------
# Model 4 — Energy-Saving Recommendations
# ---------------------------------------------------------------------------

class RecommendationsRequest(BaseModel):
    """Inputs combined from approved readings, ML predictions, and anomaly checks."""

    prediction_period: str | None = Field(
        default=None, description="Optional target period YYYY-MM"
    )
    predicted_consumption_kwh: float | None = Field(default=None, ge=0)
    predicted_generation_kwh: float | None = Field(default=None, ge=0)
    latest_approved_consumption_kwh: float | None = Field(default=None, ge=0)
    latest_approved_generation_kwh: float | None = Field(default=None, ge=0)
    historical_consumption_kwh: list[float] = Field(default_factory=list)
    historical_generation_kwh: list[float] = Field(default_factory=list)
    installation_capacity_kw: float | None = Field(default=None, gt=0)
    anomaly_detected: bool = False
    anomaly_score: float | None = Field(default=None, ge=0.0, le=1.0)
    anomaly_explanation: str | None = None
    weather_context: dict[str, Any] | None = None


class RecommendationItem(BaseModel):
    type: Literal["ANOMALY", "CONSUMPTION", "GENERATION", "SURPLUS_OPPORTUNITY", "DATA_QUALITY"]
    priority: Literal["HIGH", "MEDIUM", "LOW"]
    title: str
    explanation: str
    supporting_metrics: dict[str, Any] = Field(default_factory=dict)
    suggested_action: str
    evidence_basis: str


class RecommendationsResponse(BaseModel):
    rules_version: str
    prediction_period: str | None = None
    recommendations: list[RecommendationItem]
    disclaimer: str
