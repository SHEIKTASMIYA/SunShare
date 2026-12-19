"""Service for Model 2 — Monthly Consumption Prediction."""

from __future__ import annotations

import numpy as np
import pandas as pd

from app.models.load_models import ModelRegistry
from app.preprocessing.consumption_preprocessing import (
    CONSUMPTION_MODEL_FEATURES,
    CONSUMPTION_SHORT_FEATURES,
    build_single_prediction_features,
)
from app.schemas import ConsumptionPredictRequest, ConsumptionPredictResponse
from app.utils.explanations import format_consumption_explanation
from app.utils.validation import clean_finite_list


class ConsumptionService:
    def __init__(self, registry: ModelRegistry) -> None:
        self.registry = registry

    def predict(self, req: ConsumptionPredictRequest) -> ConsumptionPredictResponse:
        period = f"{req.target_year:04d}-{req.target_month:02d}"
        history = clean_finite_list(req.historical_consumption_kwh)
        n_hist = len(history)

        bundle = self.registry.consumption.bundle if self.registry.consumption.loaded else None
        version = str(
            (bundle or {}).get("model_version")
            or (self.registry.consumption.metadata or {}).get("model_version")
            or "1.0.0"
        )

        # Case 0: No valid history — do not fabricate a prediction!
        if n_hist == 0:
            return ConsumptionPredictResponse(
                predicted_consumption_kwh=None,
                prediction_period=period,
                lower_bound_kwh=None,
                upper_bound_kwh=None,
                model_version=version,
                model_mode="insufficient_history",
                fallback_used=True,
                input_history_months=0,
                explanation=format_consumption_explanation("none", 0, 0.0, None),
            )

        # Case 1: 1–2 months of history or model unavailable -> conservative mean fallback
        if n_hist < 3 or bundle is None:
            est = float(np.mean(history))
            mode = "history_mean_fallback" if bundle is not None else "artifact_missing_mean_fallback"
            return ConsumptionPredictResponse(
                predicted_consumption_kwh=round(est, 2),
                prediction_period=period,
                lower_bound_kwh=None,
                upper_bound_kwh=None,
                model_version=version,
                model_mode=mode,
                fallback_used=True,
                input_history_months=n_hist,
                explanation=format_consumption_explanation("history_mean_fallback", n_hist, est, est),
            )

        # Case 2: >= 3 months history -> RF model (seasonal if >=12 or prev_year supplied, else short)
        feat_dict = build_single_prediction_features(
            history_kwh=history,
            target_month=req.target_month,
            target_year=req.target_year,
            prev_year_same_month_kwh=req.prev_year_same_month_kwh,
        )
        has_seasonal = np.isfinite(feat_dict["prev_year_same_month_kwh"])
        baseline_3m = float(feat_dict["rolling_3_month_mean_kwh"])

        if has_seasonal:
            features = bundle.get("features", CONSUMPTION_MODEL_FEATURES)
            pipeline = bundle["pipeline"]
            mode = "rf_seasonal_monthly_prototype"
        else:
            features = bundle.get("short_features", CONSUMPTION_SHORT_FEATURES)
            pipeline = bundle["short_history_pipeline"]
            mode = "rf_short_history_monthly_prototype"

        X_row = pd.DataFrame([{col: feat_dict[col] for col in features}])
        pred = max(float(pipeline.predict(X_row)[0]), 0.0)

        resid_std = bundle.get("test_residual_std_kwh")
        lower = round(max(pred - 1.28 * float(resid_std), 0.0), 2) if resid_std else None
        upper = round(pred + 1.28 * float(resid_std), 2) if resid_std else None

        return ConsumptionPredictResponse(
            predicted_consumption_kwh=round(pred, 2),
            prediction_period=period,
            lower_bound_kwh=lower,
            upper_bound_kwh=upper,
            model_version=version,
            model_mode=mode,
            fallback_used=not has_seasonal,
            input_history_months=n_hist,
            explanation=format_consumption_explanation("rf_monthly_model", n_hist, pred, baseline_3m),
        )
