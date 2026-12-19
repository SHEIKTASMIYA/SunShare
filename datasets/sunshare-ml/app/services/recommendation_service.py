"""Service for Model 4 — Hybrid Energy-Saving Recommendation Engine.

Transparent rule-based engine combining outputs from Models 1–3 and approved monthly history.
Strict SunShare guardrails:
- No fake ML probabilities.
- No appliance-specific advice (unless appliance-level data is actually supplied).
- No claims of physical electricity transfer, trading, or guaranteed bill/carbon savings.
- Deduplicates recommendations and ranks by priority (HIGH > MEDIUM > LOW).
"""

from __future__ import annotations

import numpy as np

from app.models.load_models import ModelRegistry
from app.schemas import (
    RecommendationItem,
    RecommendationsRequest,
    RecommendationsResponse,
)
from app.utils.validation import clean_finite_list

DEFAULT_RULES = {
    "rules_version": "1.0.0",
    "thresholds": {
        "consumption_spike_pct": 15.0,
        "consumption_high_spike_pct": 30.0,
        "consumption_drop_pct": -20.0,
        "generation_shortfall_pct": -20.0,
        "generation_severe_shortfall_pct": -35.0,
        "surplus_ratio_threshold": 1.15,
        "surplus_min_kwh": 30.0,
        "deficit_ratio_threshold": 0.70,
        "min_history_months_for_trend": 3,
        "low_specific_yield_kwh_per_kw_day": 2.5,
        "high_specific_yield_kwh_per_kw_day": 5.5,
    },
    "priority_order": ["HIGH", "MEDIUM", "LOW"],
    "max_recommendations": 6,
    "platform_disclaimer": (
        "Recommendations are informational estimates based on provided readings and model outputs. "
        "SunShare does not physically transfer electricity, trade electricity, control the grid, "
        "or guarantee bill/carbon savings."
    ),
}


class RecommendationService:
    def __init__(self, registry: ModelRegistry) -> None:
        self.registry = registry

    def _rules(self) -> dict:
        return self.registry.recommendation_rules or DEFAULT_RULES

    def generate(self, req: RecommendationsRequest) -> RecommendationsResponse:
        rules = self._rules()
        t = rules.get("thresholds", DEFAULT_RULES["thresholds"])
        priority_rank = {
            p: idx for idx, p in enumerate(rules.get("priority_order", ["HIGH", "MEDIUM", "LOW"]))
        }
        max_recs = int(rules.get("max_recommendations", 6))

        recs: list[RecommendationItem] = []
        seen_titles: set[str] = set()

        def _add(item: RecommendationItem) -> None:
            if item.title not in seen_titles:
                seen_titles.add(item.title)
                recs.append(item)

        hist_cons = clean_finite_list(req.historical_consumption_kwh)
        hist_gen = clean_finite_list(req.historical_generation_kwh)
        cons_baseline = float(np.mean(hist_cons[-3:])) if len(hist_cons) >= 1 else None
        gen_baseline = float(np.mean(hist_gen[-3:])) if len(hist_gen) >= 1 else None

        # Rule 1: Anomaly review alert (highest operational priority)
        if req.anomaly_detected:
            _add(
                RecommendationItem(
                    type="ANOMALY",
                    priority="HIGH",
                    title="Verify flagged energy reading",
                    explanation=(
                        req.anomaly_explanation
                        or "An unusual reading was detected relative to available baseline data."
                    ),
                    supporting_metrics={
                        "anomaly_score": req.anomaly_score,
                        "requires_coordinator_review": True,
                    },
                    suggested_action=(
                        "Have the meter owner and coordinator double-check the submitted monthly "
                        "kWh reading, billing statement, or inverter log before final approval."
                    ),
                    evidence_basis="Anomaly detection output (flag-only; never auto-rejected).",
                )
            )

        # Rule 2: Consumption forecast meaningfully above user's own baseline
        if req.predicted_consumption_kwh is not None and cons_baseline and cons_baseline > 0:
            pct_diff = (req.predicted_consumption_kwh - cons_baseline) / cons_baseline * 100.0
            if pct_diff >= t["consumption_spike_pct"]:
                prio = "HIGH" if pct_diff >= t["consumption_high_spike_pct"] else "MEDIUM"
                _add(
                    RecommendationItem(
                        type="CONSUMPTION",
                        priority=prio,
                        title="Projected consumption above recent baseline",
                        explanation=(
                            f"Forecast consumption ({req.predicted_consumption_kwh:.1f} kWh) is "
                            f"{pct_diff:.1f}% above your recent approved baseline ({cons_baseline:.1f} kWh)."
                        ),
                        supporting_metrics={
                            "predicted_consumption_kwh": round(req.predicted_consumption_kwh, 2),
                            "recent_baseline_kwh": round(cons_baseline, 2),
                            "change_pct": round(pct_diff, 1),
                            "history_months_used": min(len(hist_cons), 3),
                        },
                        suggested_action=(
                            "Review overall monthly usage patterns, seasonal demand changes, "
                            "and peak-period habits. Appliance-specific suggestions require sub-meter data."
                        ),
                        evidence_basis=(
                            f"Comparison of consumption forecast against last {min(len(hist_cons), 3)} "
                            "approved monthly reading(s)."
                        ),
                    )
                )
            elif pct_diff <= t["consumption_drop_pct"]:
                _add(
                    RecommendationItem(
                        type="CONSUMPTION",
                        priority="LOW",
                        title="Projected consumption notably below recent baseline",
                        explanation=(
                            f"Forecast consumption ({req.predicted_consumption_kwh:.1f} kWh) is "
                            f"{abs(pct_diff):.1f}% below your recent approved baseline ({cons_baseline:.1f} kWh)."
                        ),
                        supporting_metrics={
                            "predicted_consumption_kwh": round(req.predicted_consumption_kwh, 2),
                            "recent_baseline_kwh": round(cons_baseline, 2),
                            "change_pct": round(pct_diff, 1),
                        },
                        suggested_action=(
                            "If occupancy has not dropped, confirm that future meter submissions "
                            "capture the full monthly billing period."
                        ),
                        evidence_basis="Consumption forecast compared against recent approved history.",
                    )
                )

        # Rule 3: Generation shortfall vs recent approved baseline
        gen_ref = (
            req.latest_approved_generation_kwh
            if req.latest_approved_generation_kwh is not None
            else None
        )
        if gen_ref is not None and req.predicted_generation_kwh and req.predicted_generation_kwh > 0:
            gen_diff_pct = (gen_ref - req.predicted_generation_kwh) / req.predicted_generation_kwh * 100.0
            if gen_diff_pct <= t["generation_shortfall_pct"]:
                prio = "HIGH" if gen_diff_pct <= t["generation_severe_shortfall_pct"] else "MEDIUM"
                _add(
                    RecommendationItem(
                        type="GENERATION",
                        priority=prio,
                        title="Solar generation below expected estimate",
                        explanation=(
                            f"Latest approved generation ({gen_ref:.1f} kWh) is {abs(gen_diff_pct):.1f}% "
                            f"below the model estimate ({req.predicted_generation_kwh:.1f} kWh)."
                        ),
                        supporting_metrics={
                            "latest_approved_generation_kwh": round(gen_ref, 2),
                            "expected_generation_kwh": round(req.predicted_generation_kwh, 2),
                            "shortfall_pct": round(gen_diff_pct, 1),
                        },
                        suggested_action=(
                            "Check for possible shading, dust/soiling on panels, inverter outages, "
                            "unusually cloudy weather, or reading entry errors."
                        ),
                        evidence_basis="Latest approved reading compared against weather-based prototype estimate.",
                    )
                )
        elif gen_baseline and gen_baseline > 0 and req.predicted_generation_kwh is not None:
            gen_diff_pct = (req.predicted_generation_kwh - gen_baseline) / gen_baseline * 100.0
            if gen_diff_pct <= t["generation_shortfall_pct"]:
                _add(
                    RecommendationItem(
                        type="GENERATION",
                        priority="MEDIUM",
                        title="Lower solar generation outlook",
                        explanation=(
                            f"Estimated generation ({req.predicted_generation_kwh:.1f} kWh) is "
                            f"{abs(gen_diff_pct):.1f}% below the recent approved average ({gen_baseline:.1f} kWh)."
                        ),
                        supporting_metrics={
                            "predicted_generation_kwh": round(req.predicted_generation_kwh, 2),
                            "recent_gen_baseline_kwh": round(gen_baseline, 2),
                            "change_pct": round(gen_diff_pct, 1),
                        },
                        suggested_action=(
                            "Plan conservative self-use expectations for the period and verify "
                            "panel cleanliness and inverter availability if output drops further."
                        ),
                        evidence_basis="Generation estimate compared against recent approved generation history.",
                    )
                )

        # Rule 4: Potential surplus or generation-consumption balance opportunity
        if (
            req.predicted_generation_kwh is not None
            and req.predicted_consumption_kwh is not None
            and req.predicted_consumption_kwh > 0
        ):
            surplus_kwh = req.predicted_generation_kwh - req.predicted_consumption_kwh
            ratio = req.predicted_generation_kwh / req.predicted_consumption_kwh
            if ratio >= t["surplus_ratio_threshold"] and surplus_kwh >= t["surplus_min_kwh"]:
                _add(
                    RecommendationItem(
                        type="SURPLUS_OPPORTUNITY",
                        priority="LOW",
                        title="Estimated monthly solar surplus opportunity",
                        explanation=(
                            f"Estimated generation ({req.predicted_generation_kwh:.1f} kWh) exceeds "
                            f"forecast consumption ({req.predicted_consumption_kwh:.1f} kWh) by about "
                            f"{surplus_kwh:.1f} kWh ({ratio:.2f}x coverage). This is an informational "
                            "estimate — SunShare does not physically transfer electricity."
                        ),
                        supporting_metrics={
                            "predicted_generation_kwh": round(req.predicted_generation_kwh, 2),
                            "predicted_consumption_kwh": round(req.predicted_consumption_kwh, 2),
                            "estimated_surplus_kwh": round(surplus_kwh, 2),
                            "coverage_ratio": round(ratio, 2),
                        },
                        suggested_action=(
                            "Consider shifting flexible daytime household activities into solar "
                            "generation hours where practical, and review community reporting "
                            "with your coordinator."
                        ),
                        evidence_basis="Balance of monthly generation and consumption forecasts (estimate only).",
                    )
                )
            elif ratio <= t["deficit_ratio_threshold"]:
                _add(
                    RecommendationItem(
                        type="CONSUMPTION",
                        priority="MEDIUM",
                        title="Generation covers under 70% of forecast demand",
                        explanation=(
                            f"Estimated generation ({req.predicted_generation_kwh:.1f} kWh) covers "
                            f"approximately {ratio * 100:.0f}% of forecast consumption "
                            f"({req.predicted_consumption_kwh:.1f} kWh)."
                        ),
                        supporting_metrics={
                            "predicted_generation_kwh": round(req.predicted_generation_kwh, 2),
                            "predicted_consumption_kwh": round(req.predicted_consumption_kwh, 2),
                            "coverage_pct": round(ratio * 100.0, 1),
                        },
                        suggested_action=(
                            "Review monthly consumption efficiency and monitor solar performance "
                            "logs; consider discussing long-term conservation goals with your coordinator."
                        ),
                        evidence_basis="Balance of monthly generation and consumption forecasts.",
                    )
                )

        # Rule 5: Data completeness / history readiness notice
        missing_inputs = []
        if req.predicted_consumption_kwh is None and len(hist_cons) < t["min_history_months_for_trend"]:
            missing_inputs.append("at least 3 approved monthly consumption readings")
        if req.predicted_generation_kwh is None and req.installation_capacity_kw is not None:
            missing_inputs.append("generation forecast inputs (capacity and weather context)")

        if missing_inputs:
            _add(
                RecommendationItem(
                    type="DATA_QUALITY",
                    priority="LOW",
                    title="Submit more approved readings to unlock stronger insights",
                    explanation=(
                        "Personalized trends and balance recommendations are limited without: "
                        + "; ".join(missing_inputs)
                        + "."
                    ),
                    supporting_metrics={
                        "consumption_history_months": len(hist_cons),
                        "generation_history_months": len(hist_gen),
                    },
                    suggested_action=(
                        "Continue submitting monthly meter readings for coordinator approval "
                        "to build reliable historical baselines."
                    ),
                    evidence_basis="Data availability check on provided request payload.",
                )
            )

        recs.sort(key=lambda r: priority_rank.get(r.priority, 99))
        recs = recs[:max_recs]

        if not recs:
            recs.append(
                RecommendationItem(
                    type="DATA_QUALITY",
                    priority="LOW",
                    title="Readings appear steady with no immediate alerts",
                    explanation=(
                        "No consumption spikes, generation shortfalls, or anomaly flags were "
                        "triggered from the provided data."
                    ),
                    supporting_metrics={
                        "consumption_history_months": len(hist_cons),
                        "generation_history_months": len(hist_gen),
                    },
                    suggested_action="Continue submitting monthly readings for coordinator review.",
                    evidence_basis="All active recommendation rules evaluated without alert triggers.",
                )
            )

        return RecommendationsResponse(
            rules_version=str(rules.get("rules_version", "1.0.0")),
            prediction_period=req.prediction_period,
            recommendations=recs,
            disclaimer=str(rules.get("platform_disclaimer", DEFAULT_RULES["platform_disclaimer"])),
        )
