"""Transparent, human-readable explanation builders for all four ML modules.

Language strictly respects SunShare's platform boundary:
- Information and coordination only (no grid control, no electricity trading/transfer).
- No guaranteed bill or carbon savings.
- No fabricated probabilities.
"""

from __future__ import annotations


def format_anomaly_explanation(reasons: list[str], fallback_used: bool) -> str:
    if not reasons:
        base = "Reading is within expected ranges compared with the available baseline."
    else:
        base = "Flagged for coordinator review: " + " ".join(reasons)
    if fallback_used:
        base += " (Evaluated with SunShare monthly statistical checks; historical approved SunShare readings are needed for a learned monthly anomaly model.)"
    return base


def format_consumption_explanation(
    mode: str,
    history_months: int,
    predicted_kwh: float,
    baseline_kwh: float | None,
) -> str:
    if mode == "rf_monthly_model":
        extra = ""
        if baseline_kwh is not None:
            diff_pct = (predicted_kwh - baseline_kwh) / max(baseline_kwh, 1e-6) * 100.0
            extra = f" This is {diff_pct:+.1f}% relative to the recent 3-month average ({baseline_kwh:.1f} kWh)."
        return (
            f"Forecast generated with the monthly RandomForestRegressor prototype using {history_months} "
            f"months of provided history.{extra} Note: this model was trained on a single external household "
            f"(UCI dataset) and should be recalibrated on approved SunShare readings for production."
        )
    if mode == "history_mean_fallback":
        return (
            f"Insufficient history ({history_months} month(s); >=3 required for lag model). "
            f"Returned a conservative fallback estimate equal to the available approved average "
            f"({predicted_kwh:.1f} kWh). This is NOT a personalized seasonal forecast."
        )
    return (
        "No valid prior approved monthly consumption history was provided. "
        "Unable to generate a personalized consumption forecast."
    )


def format_generation_explanation(
    mode: str,
    capacity_kw: float,
    weather_source: str,
    daily_est_kwh: float,
    days_in_month: int,
    monthly_est_kwh: float,
) -> str:
    if mode == "rf_daily_scaled_monthly_prototype":
        return (
            f"Estimated {daily_est_kwh:.2f} kWh/day × {days_in_month} days = {monthly_est_kwh:.1f} kWh/month "
            f"for a {capacity_kw:.2f} kW installation using weather source '{weather_source}'. "
            "Important limitation: the training data (Plant 1 & Plant 2) covers only 34 days (May–June 2020), "
            "so seasonal variation across a full year is NOT captured."
        )
    return (
        f"Estimated {daily_est_kwh:.2f} kWh/day × {days_in_month} days = {monthly_est_kwh:.1f} kWh/month "
        f"using a conservative capacity-factor fallback for a {capacity_kw:.2f} kW installation "
        f"(weather source: '{weather_source}'). Provide local irradiance/temperature inputs or longer-term "
        "approved installation history to improve accuracy."
    )
