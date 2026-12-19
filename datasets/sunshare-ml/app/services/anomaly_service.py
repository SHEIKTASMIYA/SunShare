"""Service for Model 1 — Anomaly Detection.

Architecture strictly separates:
1. Monthly SunShare endpoint -> transparent statistical/rule-based checks (safe for real kWh).
2. Interval research endpoint -> Isolation Forest trained on normalized 30-min smart_meter_data.csv.

Suspicious readings are ALWAYS flagged for coordinator review (`requires_review=True`);
this service NEVER auto-rejects a reading.
"""

from __future__ import annotations

import calendar
import numpy as np
import pandas as pd

from app.models.load_models import ModelRegistry
from app.preprocessing.anomaly_preprocessing import (
    INTERVAL_MODEL_FEATURES,
    build_interval_features,
)
from app.schemas import (
    AnomalyDetectRequest,
    AnomalyDetectResponse,
    IntervalAnomalyDetectRequest,
)
from app.utils.explanations import format_anomaly_explanation
from app.utils.validation import clean_finite_list


def _modified_z_score(value: float, history: list[float]) -> tuple[float, float, float]:
    """Return (modified_z, median, scale) using MAD with safe fallback to std."""
    arr = np.asarray(history, dtype=float)
    median = float(np.median(arr))
    mad = float(np.median(np.abs(arr - median)))
    if mad > 1e-6:
        scale = 1.4826 * mad
    else:
        std = float(np.std(arr, ddof=1)) if len(arr) >= 2 else 0.0
        scale = std if std > 1e-6 else max(abs(median) * 0.15, 1.0)
    return (value - median) / scale, median, scale


class AnomalyService:
    def __init__(self, registry: ModelRegistry) -> None:
        self.registry = registry

    def _version(self) -> str:
        meta = self.registry.anomaly.metadata or {}
        return str(meta.get("model_version", "1.0.0"))

    def detect_monthly(self, req: AnomalyDetectRequest) -> AnomalyDetectResponse:
        if req.consumption_kwh is None and req.generation_kwh is None:
            raise ValueError("Provide at least one of consumption_kwh or generation_kwh.")

        flags: list[str] = []
        reasons: list[str] = []
        component_scores: list[float] = []
        days_in_month = calendar.monthrange(req.reporting_year, req.reporting_month)[1]

        # 1. Consumption checks against approved historical monthly readings
        hist_cons = clean_finite_list(req.historical_consumption_kwh)
        if req.consumption_kwh is not None:
            if req.consumption_kwh == 0.0 and hist_cons and np.median(hist_cons) > 20.0:
                flags.append("CONSUMPTION_UNEXPECTED_ZERO")
                reasons.append(
                    f"Consumption is 0 kWh vs historical median {np.median(hist_cons):.1f} kWh."
                )
                component_scores.append(0.90)
            elif len(hist_cons) >= 3:
                mz, med, _ = _modified_z_score(req.consumption_kwh, hist_cons)
                if abs(mz) >= 3.5:
                    direction = "high" if mz > 0 else "low"
                    flags.append(f"CONSUMPTION_{direction.upper()}_OUTLIER")
                    reasons.append(
                        f"Consumption ({req.consumption_kwh:.1f} kWh) is unusually {direction} "
                        f"compared with approved history median ({med:.1f} kWh; modified z={mz:.2f})."
                    )
                    component_scores.append(float(np.clip(abs(mz) / 5.0, 0.55, 0.99)))
                elif abs(mz) >= 2.5:
                    component_scores.append(float(np.clip(abs(mz) / 6.0, 0.35, 0.55)))
                else:
                    component_scores.append(float(np.clip(abs(mz) / 6.0, 0.02, 0.34)))
            elif len(hist_cons) >= 1:
                med = float(np.median(hist_cons))
                if med > 0:
                    ratio = req.consumption_kwh / med
                    if ratio >= 2.0 or ratio <= 0.3:
                        flags.append("CONSUMPTION_LARGE_RATIO_SHIFT")
                        reasons.append(
                            f"Consumption ({req.consumption_kwh:.1f} kWh) differs strongly from "
                            f"limited history ({med:.1f} kWh; ratio={ratio:.2f}x)."
                        )
                        component_scores.append(0.72)
                    else:
                        component_scores.append(float(np.clip(abs(ratio - 1.0) * 0.4, 0.05, 0.45)))

        # 2. Generation checks against installation capacity & approved history
        hist_gen = clean_finite_list(req.historical_generation_kwh)
        if req.generation_kwh is not None:
            if req.installation_capacity_kw is not None:
                # Physical upper sanity bound: ~7.5 peak-sun-hours/day is extreme for most sites
                phys_max_kwh = req.installation_capacity_kw * 7.5 * days_in_month
                if req.generation_kwh > phys_max_kwh:
                    flags.append("GENERATION_ABOVE_PHYSICAL_BOUND")
                    reasons.append(
                        f"Generation ({req.generation_kwh:.1f} kWh) exceeds plausible monthly upper "
                        f"bound ({phys_max_kwh:.1f} kWh) for a {req.installation_capacity_kw:.2f} kW installation."
                    )
                    component_scores.append(0.95)
                elif req.generation_kwh == 0.0:
                    flags.append("GENERATION_ZERO_WITH_CAPACITY")
                    reasons.append(
                        f"Generation is 0 kWh for an active {req.installation_capacity_kw:.2f} kW installation; "
                        "verify meter or inverter status."
                    )
                    component_scores.append(0.85)
                else:
                    spec_yield = req.generation_kwh / (req.installation_capacity_kw * days_in_month)
                    if spec_yield < 1.0:
                        flags.append("GENERATION_VERY_LOW_YIELD")
                        reasons.append(
                            f"Specific yield ({spec_yield:.2f} kWh/kW/day) is unusually low; "
                            "verify reading accuracy, shading, or downtime."
                        )
                        component_scores.append(0.70)
                    else:
                        component_scores.append(0.10)

            if len(hist_gen) >= 3:
                mz, med, _ = _modified_z_score(req.generation_kwh, hist_gen)
                if abs(mz) >= 3.5:
                    direction = "high" if mz > 0 else "low"
                    flags.append(f"GENERATION_{direction.upper()}_OUTLIER")
                    reasons.append(
                        f"Generation ({req.generation_kwh:.1f} kWh) is unusually {direction} "
                        f"versus approved history median ({med:.1f} kWh; modified z={mz:.2f})."
                    )
                    component_scores.append(float(np.clip(abs(mz) / 5.0, 0.55, 0.99)))
                else:
                    component_scores.append(float(np.clip(abs(mz) / 6.0, 0.02, 0.45)))

        is_anomaly = len(flags) > 0
        score = round(max(component_scores), 3) if component_scores else 0.0
        explanation = format_anomaly_explanation(reasons, fallback_used=True)

        return AnomalyDetectResponse(
            anomaly=is_anomaly,
            anomaly_score=score,
            score_direction="higher_means_more_anomalous",
            model_version=self._version(),
            model_mode="monthly_statistical_fallback",
            requires_review=is_anomaly,
            flags=flags,
            explanation=explanation,
        )

    def detect_interval_research(
        self, req: IntervalAnomalyDetectRequest
    ) -> AnomalyDetectResponse:
        if not self.registry.anomaly.loaded or self.registry.anomaly.bundle is None:
            raise RuntimeError("Isolation Forest artifact is not loaded.")

        bundle = self.registry.anomaly.bundle
        pipeline = bundle["pipeline"]
        score_lo = float(bundle["score_lo"])
        score_hi = float(bundle["score_hi"])
        features = bundle.get("features", INTERVAL_MODEL_FEATURES)

        # Build synthetic timestamp at requested hour_of_day for cyclical encoding
        hour = int(req.hour_of_day)
        minute = int(round((req.hour_of_day - hour) * 60)) % 60
        df = pd.DataFrame(
            [
                {
                    "Timestamp": f"2024-01-01 {hour:02d}:{minute:02d}:00",
                    "Electricity_Consumed": req.electricity_consumed,
                    "Temperature": req.temperature,
                    "Humidity": req.humidity,
                    "Wind_Speed": req.wind_speed,
                    "Avg_Past_Consumption": req.avg_past_consumption,
                }
            ]
        )
        X = build_interval_features(df)[features]
        raw_score = float(-pipeline.decision_function(X)[0])
        norm_score = float(np.clip((raw_score - score_lo) / max(score_hi - score_lo, 1e-6), 0.0, 1.0))
        is_anomaly = bool(pipeline.predict(X)[0] == -1)

        explanation = (
            "Normalized 30-minute interval flagged as anomalous by Isolation Forest research model."
            if is_anomaly
            else "Normalized 30-minute interval appears consistent with training baseline."
        )
        return AnomalyDetectResponse(
            anomaly=is_anomaly,
            anomaly_score=round(norm_score, 4),
            score_direction="higher_means_more_anomalous",
            model_version=str(bundle.get("model_version", self._version())),
            model_mode="interval_isolation_forest_research",
            requires_review=is_anomaly,
            flags=["INTERVAL_IFOREST_ANOMALY"] if is_anomaly else [],
            explanation=explanation,
        )
