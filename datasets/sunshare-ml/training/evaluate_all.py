"""Assemble outputs/dataset_quality_report.csv and outputs/model_metrics.csv from real artifacts."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from app.config import get_settings


def build_reports(homec_summary: dict | None = None) -> None:
    settings = get_settings()
    settings.outputs_dir.mkdir(parents=True, exist_ok=True)

    anom_meta = json.loads(settings.anomaly_metadata_path.read_text(encoding="utf-8"))
    cons_meta = json.loads(settings.consumption_metadata_path.read_text(encoding="utf-8"))
    gen_meta = json.loads(settings.generation_metadata_path.read_text(encoding="utf-8"))

    # 1. Model Metrics CSV
    metric_rows = []

    for model_key, m in anom_meta["metrics_test"].items():
        metric_rows.append(
            {
                "feature": "anomaly_detection",
                "model_or_baseline": model_key,
                "split": anom_meta["split_strategy"],
                "target_unit": "binary (0=Normal, 1=Abnormal)",
                "precision": m["precision"],
                "recall": m["recall"],
                "f1": m["f1"],
                "roc_auc": m["roc_auc"],
                "pr_auc": m["pr_auc"],
                "tn": m["tn"],
                "fp": m["fp"],
                "fn": m["fn"],
                "tp": m["tp"],
                "mae_kwh": None,
                "rmse_kwh": None,
                "r2": None,
                "n_eval": m["support_total"],
                "production_ready": False,
                "note": "Evaluated on normalized 30-min research dataset; monthly API uses statistical fallback.",
            }
        )

    for model_key, m in cons_meta["metrics_test"].items():
        metric_rows.append(
            {
                "feature": "consumption_prediction",
                "model_or_baseline": model_key,
                "split": cons_meta["split_strategy"],
                "target_unit": "kWh/month",
                "precision": None,
                "recall": None,
                "f1": None,
                "roc_auc": None,
                "pr_auc": None,
                "tn": None,
                "fp": None,
                "fn": None,
                "tp": None,
                "mae_kwh": m["mae_kwh"],
                "rmse_kwh": m["rmse_kwh"],
                "r2": m["r2"],
                "n_eval": m["n_samples"],
                "production_ready": False,
                "note": "Single-household UCI prototype (Sceaux, France, 2007–2010).",
            }
        )

    for model_key, m in gen_meta["metrics_test"].items():
        metric_rows.append(
            {
                "feature": "generation_prediction",
                "model_or_baseline": model_key,
                "split": gen_meta["split_strategy"],
                "target_unit": "kWh/day (per inverter)",
                "precision": None,
                "recall": None,
                "f1": None,
                "roc_auc": None,
                "pr_auc": None,
                "tn": None,
                "fp": None,
                "fn": None,
                "tp": None,
                "mae_kwh": m["mae_kwh"],
                "rmse_kwh": m["rmse_kwh"],
                "r2": m["r2"],
                "n_eval": m["n_samples"],
                "production_ready": False,
                "note": "34-day Indian solar plants prototype (May–June 2020); scaled to monthly in API.",
            }
        )

    pd.DataFrame(metric_rows).to_csv(settings.outputs_dir / "model_metrics.csv", index=False)

    # 2. Dataset Quality Report CSV
    cons_q = cons_meta["data_quality"]
    gen_q = gen_meta["data_quality"]
    plants = {p["plant_label"]: p for p in gen_q["plants"]}

    quality_rows = [
        {
            "dataset_name": "smart_meter_data.csv",
            "assigned_feature": "Model 1 — Anomaly Detection",
            "raw_rows": 5000,
            "columns": 7,
            "sampling_interval": "30 minutes",
            "date_start": "2024-01-01 00:00:00",
            "date_end": "2024-04-14 03:30:00",
            "missing_values_summary": "0 nulls",
            "exact_duplicates": 0,
            "distinct_entities": "1 unlabeled series",
            "units": "Unitless normalized [0, 1] (undocumented physical units)",
            "matches_sunshare_monthly_kwh": "No (30-min normalized interval data)",
            "cleaning_and_exclusions": "Anomaly_Label excluded from IForest features; chronological 70/30 split; monthly endpoint uses statistical fallback.",
        },
        {
            "dataset_name": cons_q["source"],
            "assigned_feature": "Model 2 — Consumption Prediction",
            "raw_rows": cons_q["raw_rows"],
            "columns": 9,
            "sampling_interval": "1 minute",
            "date_start": cons_q["date_start"],
            "date_end": cons_q["date_end"],
            "missing_values_summary": f"{cons_q['missing_power_rows']} missing power rows ({cons_q['missing_power_pct']}%)",
            "exact_duplicates": cons_q["exact_duplicates"],
            "distinct_entities": "1 household (France)",
            "units": "Global_active_power in kW -> /60 for kWh/min; Sub_metering in Wh -> /1000 for kWh",
            "matches_sunshare_monthly_kwh": "Partial (valid monthly kWh totals, but only 1 household, no weather)",
            "cleaning_and_exclusions": (
                f"Excluded partial boundary months {cons_q['excluded_months']}; "
                f"gap-scaled interior months {cons_q['gap_scaled_months']}; "
                f"{cons_q['usable_months']} usable months. Missing values never replaced with 0."
            ),
        },
        {
            "dataset_name": f"{plants['Plant_1']['gen_source']} + {plants['Plant_1']['wx_source']}",
            "assigned_feature": "Model 3 — Solar Generation Prediction",
            "raw_rows": plants["Plant_1"]["gen_rows"],
            "columns": 7,
            "sampling_interval": "15 minutes",
            "date_start": plants["Plant_1"]["date_start"],
            "date_end": plants["Plant_1"]["date_end"],
            "missing_values_summary": f"0 nulls; {plants['Plant_1']['daytime_zero_ac_intervals']} daytime AC==0 intervals",
            "exact_duplicates": 0,
            "distinct_entities": f"1 plant ({plants['Plant_1']['inverters']} inverters)",
            "units": "AC_POWER in kW (*0.25=kWh); DC_POWER ~10.22x scaled artifact excluded; IRRADIATION assumed kW/m^2",
            "matches_sunshare_monthly_kwh": "No (only 34 days; daily prototype scaled to monthly)",
            "cleaning_and_exclusions": f"Parsed DD-MM-YYYY date format; kept {plants['Plant_1']['daily_rows_usable']}/{plants['Plant_1']['daily_rows_total']} inverter-days.",
        },
        {
            "dataset_name": f"{plants['Plant_2']['gen_source']} + {plants['Plant_2']['wx_source']}",
            "assigned_feature": "Model 3 — Solar Generation Prediction",
            "raw_rows": plants["Plant_2"]["gen_rows"],
            "columns": 7,
            "sampling_interval": "15 minutes",
            "date_start": plants["Plant_2"]["date_start"],
            "date_end": plants["Plant_2"]["date_end"],
            "missing_values_summary": f"0 nulls; {plants['Plant_2']['daytime_zero_ac_intervals']} daytime AC==0 intervals",
            "exact_duplicates": 0,
            "distinct_entities": f"1 plant ({plants['Plant_2']['inverters']} inverters)",
            "units": "AC_POWER in kW (*0.25=kWh); DC/AC ratio ~1.02; IRRADIATION assumed kW/m^2",
            "matches_sunshare_monthly_kwh": "No (only 34 days; daily prototype scaled to monthly)",
            "cleaning_and_exclusions": f"Excluded major outage/zero-output days; kept {plants['Plant_2']['daily_rows_usable']}/{plants['Plant_2']['daily_rows_total']} inverter-days.",
        },
        {
            "dataset_name": (homec_summary or {}).get("source", "HomeC.csv.zip"),
            "assigned_feature": "Model 4 — Energy-Saving Recommendations",
            "raw_rows": (homec_summary or {}).get("raw_rows", 503911),
            "columns": 32,
            "sampling_interval": "1 minute (inferred; raw time increments by +1s)",
            "date_start": (homec_summary or {}).get("inferred_date_start", "2016-01-01 05:00:00+00:00"),
            "date_end": (homec_summary or {}).get("inferred_date_end", "2016-12-16 03:29:00+00:00"),
            "missing_values_summary": (
                f"{(homec_summary or {}).get('dropped_malformed_time_rows', 1)} malformed footer row ('\\'); "
                f"{(homec_summary or {}).get('coerced_non_numeric_cloudcover_rows', 58)} literal 'cloudCover' strings"
            ),
            "exact_duplicates": 0,
            "distinct_entities": "1 home",
            "units": "Power columns in kW (/60=kWh/min); temperature in deg F (converted to deg C)",
            "matches_sunshare_monthly_kwh": "Reference scenarios only (live engine uses SunShare monthly kWh + ML outputs)",
            "cleaning_and_exclusions": "Dropped malformed trailing row; coerced bad cloudCover to NaN; reconstructed 1-min cadence proven by solar diurnal autocorrelation.",
        },
    ]
    pd.DataFrame(quality_rows).to_csv(
        settings.outputs_dir / "dataset_quality_report.csv", index=False
    )
    print(f"[Evaluate] Wrote model_metrics.csv ({len(metric_rows)} rows) and dataset_quality_report.csv ({len(quality_rows)} rows).")


if __name__ == "__main__":
    build_reports()
