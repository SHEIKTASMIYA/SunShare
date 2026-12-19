"""Profile HomeC.csv and generate outputs/recommendations.csv via RecommendationService.

VERIFIED DATA QUIRKS IN HomeC.csv:
1. Trailing malformed row (index 503910: time='\\', all other columns NaN) — dropped and logged.
2. `cloudCover` contains 58 literal strings 'cloudCover' — coerced to NaN and logged.
3. `time` column increments by +1 per row instead of +60 seconds!
   Diurnal proof via autocorrelation:
   - Solar lag=720 rows (12h if 1-min): -0.3211 (day vs night)
   - Solar lag=1440 rows (24h if 1-min): +0.7111 (day to next day)
   - 30-day chunk temperature mean follows full year cycle: 28°F -> 73°F -> 29°F.
   Therefore we reconstruct an INFERRED 1-minute cadence from the starting timestamp
   (2016-01-01 05:00:00 UTC) and document it clearly.
4. `gen [kW]` and `Solar [kW]` are identical (max abs diff = 0.0).
5. `use [kW]` and `House overall [kW]` are identical.
6. Energy conversion: 1-min average kW / 60.0 = kWh/min.
7. Appliance columns exist in HomeC.csv, but SunShare's monthly recommendation rules
   intentionally do NOT emit appliance-specific advice because SunShare stores monthly totals.
"""

from __future__ import annotations

import json
import sys
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from app.config import get_settings
from app.models.load_models import ModelRegistry
from app.schemas import RecommendationsRequest
from app.services.anomaly_service import AnomalyService
from app.services.recommendation_service import RecommendationService
from app.schemas import AnomalyDetectRequest


def _read_homec(raw_dir: Path) -> tuple[pd.DataFrame, str]:
    csv_path = raw_dir / "HomeC.csv"
    zip_path = raw_dir / "HomeC.csv.zip"
    usecols = [
        "time",
        "use [kW]",
        "gen [kW]",
        "Solar [kW]",
        "temperature",
        "humidity",
        "cloudCover",
        "summary",
    ]
    if csv_path.exists():
        return pd.read_csv(csv_path, usecols=usecols, low_memory=False), csv_path.name
    if zip_path.exists():
        with zipfile.ZipFile(zip_path) as zf:
            member = zf.namelist()[0]
            with zf.open(member) as f:
                return pd.read_csv(f, usecols=usecols, low_memory=False), f"{zip_path.name}:{member}"
    raise FileNotFoundError(f"HomeC.csv(.zip) not found in {raw_dir}")


def generate_recommendations_and_homec_profile() -> dict:
    settings = get_settings()
    df, source_desc = _read_homec(settings.raw_data_dir)

    raw_rows = len(df)
    t_num = pd.to_numeric(df["time"], errors="coerce")
    bad_time_rows = int(t_num.isna().sum())
    df = df.loc[t_num.notna()].copy().reset_index(drop=True)
    start_unix = int(t_num.dropna().iloc[0])

    cc_num = pd.to_numeric(df["cloudCover"], errors="coerce")
    bad_cloud_rows = int(cc_num.isna().sum())
    df["cloudCover_num"] = cc_num

    # Reconstruct INFERRED 1-minute cadence (verified via solar diurnal autocorrelation)
    start_ts = pd.to_datetime(start_unix, unit="s", utc=True)
    df["inferred_ts_utc"] = start_ts + pd.to_timedelta(np.arange(len(df)), unit="m")
    df["date"] = df["inferred_ts_utc"].dt.date
    df["month_period"] = df["inferred_ts_utc"].dt.tz_localize(None).dt.to_period("M").astype(str)

    # Energy integration: 1-min kW / 60 = kWh per minute
    df["use_kwh"] = pd.to_numeric(df["use [kW]"], errors="coerce") / 60.0
    df["solar_kwh"] = pd.to_numeric(df["Solar [kW]"], errors="coerce") / 60.0
    df["temp_c"] = (pd.to_numeric(df["temperature"], errors="coerce") - 32.0) * 5.0 / 9.0

    # Save daily summary (for transparency & documentation)
    daily = df.groupby("date").agg(
        minutes_observed=("use_kwh", "count"),
        use_kwh=("use_kwh", lambda s: s.sum(min_count=1)),
        solar_kwh=("solar_kwh", lambda s: s.sum(min_count=1)),
        temp_mean_c=("temp_c", "mean"),
        humidity_mean=("humidity", "mean"),
        cloud_cover_mean=("cloudCover_num", "mean"),
    ).reset_index()
    daily["net_use_minus_solar_kwh"] = daily["use_kwh"] - daily["solar_kwh"]
    daily["date"] = daily["date"].astype(str)
    daily["source_row_number"] = np.arange(1, len(daily) + 1)

    settings.processed_data_dir.mkdir(parents=True, exist_ok=True)
    daily.to_csv(settings.processed_data_dir / "homec_daily_summary.csv", index=False)

    # Aggregate HomeC monthly summary (inferred cadence) strictly as scenario benchmarks
    monthly = df.groupby("month_period").agg(
        minutes_observed=("use_kwh", "count"),
        use_kwh=("use_kwh", lambda s: float(s.sum(min_count=1))),
        solar_kwh=("solar_kwh", lambda s: float(s.sum(min_count=1))),
        temp_mean_c=("temp_c", "mean"),
    ).reset_index()
    monthly = monthly[monthly["minutes_observed"] >= 20000].reset_index(drop=True)

    # Run the real RecommendationService + AnomalyService across HomeC monthly windows
    registry = ModelRegistry(settings)
    rec_service = RecommendationService(registry)
    anom_service = AnomalyService(registry)

    rec_rows = []
    scenario_idx = 0
    for i in range(3, len(monthly)):
        row = monthly.iloc[i]
        hist_use = monthly["use_kwh"].iloc[:i].round(2).tolist()
        hist_gen = monthly["solar_kwh"].iloc[:i].round(2).tolist()
        yr, mo = map(int, row["month_period"].split("-"))

        anom_resp = anom_service.detect_monthly(
            AnomalyDetectRequest(
                reporting_month=mo,
                reporting_year=yr,
                consumption_kwh=round(float(row["use_kwh"]), 2),
                generation_kwh=round(float(row["solar_kwh"]), 2),
                historical_consumption_kwh=hist_use,
                historical_generation_kwh=hist_gen,
            )
        )
        rec_resp = rec_service.generate(
            RecommendationsRequest(
                prediction_period=row["month_period"],
                predicted_consumption_kwh=round(float(row["use_kwh"]), 2),
                predicted_generation_kwh=round(float(row["solar_kwh"]), 2),
                latest_approved_consumption_kwh=round(float(hist_use[-1]), 2),
                latest_approved_generation_kwh=round(float(hist_gen[-1]), 2),
                historical_consumption_kwh=hist_use,
                historical_generation_kwh=hist_gen,
                anomaly_detected=anom_resp.anomaly,
                anomaly_score=anom_resp.anomaly_score,
                anomaly_explanation=anom_resp.explanation if anom_resp.anomaly else None,
            )
        )
        scenario_idx += 1
        for rec in rec_resp.recommendations:
            rec_rows.append(
                {
                    "source_row_number": scenario_idx,
                    "scenario_period_inferred": row["month_period"],
                    "source": "HomeC_inferred_1min_monthly_scenario",
                    "type": rec.type,
                    "priority": rec.priority,
                    "title": rec.title,
                    "explanation": rec.explanation,
                    "suggested_action": rec.suggested_action,
                    "supporting_metrics_json": json.dumps(rec.supporting_metrics),
                    "evidence_basis": rec.evidence_basis,
                }
            )

    # Also add one clearly labelled surplus-opportunity example derived from solar-scaled ratio
    surplus_resp = rec_service.generate(
        RecommendationsRequest(
            prediction_period="example-surplus-scenario",
            predicted_consumption_kwh=260.0,
            predicted_generation_kwh=420.0,
            latest_approved_generation_kwh=395.0,
            historical_consumption_kwh=[250.0, 265.0, 255.0],
            historical_generation_kwh=[380.0, 400.0, 395.0],
            installation_capacity_kw=3.5,
            anomaly_detected=False,
        )
    )
    for rec in surplus_resp.recommendations:
        rec_rows.append(
            {
                "source_row_number": scenario_idx + 1,
                "scenario_period_inferred": "synthetic_demo_only",
                "source": "synthetic_rule_verification_not_real_customer",
                "type": rec.type,
                "priority": rec.priority,
                "title": rec.title,
                "explanation": rec.explanation,
                "suggested_action": rec.suggested_action,
                "supporting_metrics_json": json.dumps(rec.supporting_metrics),
                "evidence_basis": rec.evidence_basis,
            }
        )

    settings.outputs_dir.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(rec_rows).to_csv(settings.outputs_dir / "recommendations.csv", index=False)

    summary = {
        "source": source_desc,
        "raw_rows": raw_rows,
        "dropped_malformed_time_rows": bad_time_rows,
        "coerced_non_numeric_cloudcover_rows": bad_cloud_rows,
        "valid_rows": int(len(df)),
        "inferred_date_start": str(df["inferred_ts_utc"].min()),
        "inferred_date_end": str(df["inferred_ts_utc"].max()),
        "daily_summary_rows": int(len(daily)),
        "monthly_scenarios_evaluated": scenario_idx,
        "recommendations_generated": int(len(rec_rows)),
        "cadence_note": "Raw time incremented by +1s; diurnal solar autocorrelation proves 1-min sampling.",
    }
    print(
        f"[Recommendations] Done. HomeC valid rows={len(df)} (dropped {bad_time_rows} malformed footer, "
        f"coerced {bad_cloud_rows} bad cloudCover). Generated {len(rec_rows)} recommendation rows."
    )
    return summary


if __name__ == "__main__":
    generate_recommendations_and_homec_profile()
