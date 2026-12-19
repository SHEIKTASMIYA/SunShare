"""Service for Model 3 — Weather-Based Solar Generation Prediction.

Handles the utility-vs-residential scale mismatch cleanly:
- Plant 1 & 2 inverters are utility-scale (~1,100–1,400 kW proxy).
- RandomForestRegressor trees cannot extrapolate below their training capacity range.
- Therefore:
  * If requested capacity is inside the training inverter range AND weather is provided ->
    call the fitted RF model directly (`rf_daily_scaled_monthly_prototype`).
  * If requested capacity is outside the training range (e.g., 3–10 kW rooftop) AND
    weather is provided -> query the RF model at the midpoint training capacity to derive
    a weather-adjusted specific yield (kWh/kW/day), and scale physically to requested kW
    (`rf_specific_yield_scaled_prototype`).
  * If weather is NOT provided -> use conservative PR × reference irradiance fallback
    (`capacity_factor_fallback`).
"""

from __future__ import annotations

import calendar
import numpy as np
import pandas as pd

from app.models.load_models import ModelRegistry
from app.preprocessing.generation_preprocessing import (
    GENERATION_DAILY_FEATURES,
    GENERATION_NO_MODULE_TEMP_FEATURES,
    estimate_module_temp,
)
from app.schemas import GenerationPredictRequest, GenerationPredictResponse
from app.utils.explanations import format_generation_explanation


class GenerationService:
    def __init__(self, registry: ModelRegistry) -> None:
        self.registry = registry

    def predict(self, req: GenerationPredictRequest) -> GenerationPredictResponse:
        period = f"{req.target_year:04d}-{req.target_month:02d}"
        days_in_month = calendar.monthrange(req.target_year, req.target_month)[1]

        bundle = self.registry.generation.bundle if self.registry.generation.loaded else None
        version = str(
            (bundle or {}).get("model_version")
            or (self.registry.generation.metadata or {}).get("model_version")
            or "1.0.0"
        )

        # Fallback constants if artifact missing
        # Note: training inverters use an AC-power 99.5th-pct proxy (typical DC/AC ratio ~1.25–1.30),
        # so the learned AC-proxy ratio (~1.00) must NOT be applied directly as DC nameplate PR for
        # small residential rooftops. Use conservative DC-nameplate PR=0.78 outside the utility range.
        ac_proxy_pr = float((bundle or {}).get("performance_ratio_pr", 0.78))
        residential_dc_pr = 0.78
        ref_irr = float((bundle or {}).get("ref_daily_irradiation_kwh_m2", 5.2))
        cap_range = (bundle or {}).get("training_capacity_range_kw", [1000.0, 1450.0])
        in_cap_range = cap_range[0] <= req.installation_capacity_kw <= cap_range[1]
        active_pr = ac_proxy_pr if in_cap_range else residential_dc_pr

        weather_available = (
            req.daily_irradiation_kwh_m2 is not None and req.ambient_temp_mean_c is not None
        )

        # Case 1: Artifact missing OR no weather inputs -> conservative physics fallback
        if bundle is None or not weather_available:
            irr = req.daily_irradiation_kwh_m2 if req.daily_irradiation_kwh_m2 is not None else ref_irr
            daily_kwh = max(active_pr * req.installation_capacity_kw * irr, 0.0)
            monthly_kwh = daily_kwh * days_in_month
            mode = (
                "capacity_factor_fallback"
                if bundle is not None
                else "artifact_missing_physics_fallback"
            )
            return GenerationPredictResponse(
                predicted_generation_kwh=round(monthly_kwh, 2),
                predicted_daily_kwh=round(daily_kwh, 2),
                prediction_period=period,
                lower_bound_kwh=round(monthly_kwh * 0.80, 2),
                upper_bound_kwh=round(monthly_kwh * 1.15, 2),
                model_version=version,
                model_mode=mode,
                fallback_used=True,
                weather_source=req.weather_source if req.daily_irradiation_kwh_m2 is not None else "training_median_fallback",
                explanation=format_generation_explanation(
                    "fallback",
                    req.installation_capacity_kw,
                    req.weather_source if req.daily_irradiation_kwh_m2 is not None else "training_median_fallback",
                    daily_kwh,
                    days_in_month,
                    monthly_kwh,
                ),
            )

        # Case 2: Weather provided AND model loaded
        daylight_hours = req.daylight_hours if req.daylight_hours is not None else 12.0
        amb_mean = float(req.ambient_temp_mean_c)
        amb_max = float(req.ambient_temp_max_c) if req.ambient_temp_max_c is not None else amb_mean + 5.0
        irr = float(req.daily_irradiation_kwh_m2)

        query_cap = (
            req.installation_capacity_kw
            if in_cap_range
            else float(np.mean(cap_range))
        )

        if req.module_temp_mean_c is not None:
            mod_temp = float(req.module_temp_mean_c)
            features = bundle.get("features", GENERATION_DAILY_FEATURES)
            pipeline = bundle["pipeline"]
            row = {
                "installation_capacity_kw": query_cap,
                "daily_irradiation_kwh_m2": irr,
                "ambient_temp_mean_c": amb_mean,
                "module_temp_mean_c": mod_temp,
                "ambient_temp_max_c": amb_max,
                "daylight_hours": daylight_hours,
                "module_minus_ambient_c": mod_temp - amb_mean,
            }
        else:
            features = bundle.get("no_module_temp_features", GENERATION_NO_MODULE_TEMP_FEATURES)
            pipeline = bundle["no_module_temp_pipeline"]
            row = {
                "installation_capacity_kw": query_cap,
                "daily_irradiation_kwh_m2": irr,
                "ambient_temp_mean_c": amb_mean,
                "ambient_temp_max_c": amb_max,
                "daylight_hours": daylight_hours,
            }

        X_row = pd.DataFrame([{c: row[c] for c in features}])
        raw_daily_kwh = max(float(pipeline.predict(X_row)[0]), 0.0)

        if in_cap_range:
            daily_kwh = raw_daily_kwh
            mode = "rf_daily_scaled_monthly_prototype"
            fallback_used = False
        else:
            # Blend RF-derived weather-adjusted AC-proxy yield (normalized by typical DC/AC=1.28)
            # with conservative DC-nameplate PR=0.78 so residential rooftops scale physically.
            rf_spec_yield_dc_adj = (raw_daily_kwh / max(query_cap, 1e-6)) / 1.28
            phys_spec_yield = residential_dc_pr * irr
            # Keep RF adjustment physically anchored when irradiation is far from training range
            if 1.5 <= irr <= 8.0:
                spec_yield = 0.5 * rf_spec_yield_dc_adj + 0.5 * phys_spec_yield
            else:
                spec_yield = phys_spec_yield
            daily_kwh = max(spec_yield * req.installation_capacity_kw, 0.0)
            mode = "rf_specific_yield_scaled_prototype"
            fallback_used = True

        monthly_kwh = daily_kwh * days_in_month
        # Transparent rough uncertainty band reflecting 34-day training horizon
        lower = round(max(monthly_kwh * 0.85, 0.0), 2)
        upper = round(monthly_kwh * 1.15, 2)

        expl = format_generation_explanation(
            "rf_daily_scaled_monthly_prototype",
            req.installation_capacity_kw,
            req.weather_source,
            daily_kwh,
            days_in_month,
            monthly_kwh,
        )
        if not in_cap_range:
            expl += (
                f" Note: requested capacity ({req.installation_capacity_kw:.2f} kW) is outside "
                f"the utility-scale training inverter range ({cap_range[0]:.0f}–{cap_range[1]:.0f} kW), "
                "so specific yield (kWh/kW/day) was blended with the learned physics performance ratio."
            )

        return GenerationPredictResponse(
            predicted_generation_kwh=round(monthly_kwh, 2),
            predicted_daily_kwh=round(daily_kwh, 2),
            prediction_period=period,
            lower_bound_kwh=lower,
            upper_bound_kwh=upper,
            model_version=version,
            model_mode=mode,
            fallback_used=fallback_used,
            weather_source=req.weather_source,
            explanation=expl,
        )
