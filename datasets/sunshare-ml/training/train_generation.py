"""Train Model 3 — Weather-Based Solar Generation Prediction (Daily Inverter Prototype).

Datasets: Plant_1 & Plant_2 Generation + Weather Sensor Data (May 15 – June 17, 2020 = 34 days).
CRITICAL LIMITATION:
- 34 days cannot validly train a seasonal monthly solar model.
- This script trains a DAILY inverter-level RandomForestRegressor (kWh/day) using
  verified AC_POWER * 0.25h energy integration (DC_POWER excluded due to Plant 1 10x artifact).
- Split is strictly CHRONOLOGICAL by date across both plants (~70% earliest dates train,
  ~30% latest dates test) to avoid future-weather leakage.
- At live monthly inference time, `app/services/generation_service.py` multiplies predicted
  daily kWh × days in target month and explicitly labels it as a short-dataset prototype.
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.pipeline import Pipeline

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from app.config import get_settings
from app.preprocessing.generation_preprocessing import (
    GENERATION_DAILY_FEATURES,
    GENERATION_NO_MODULE_TEMP_FEATURES,
    load_solar_daily_dataset,
)

RANDOM_STATE = 42


def _reg_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "mae_kwh": round(float(mean_absolute_error(y_true, y_pred)), 3),
        "rmse_kwh": round(float(root_mean_squared_error(y_true, y_pred)), 3),
        "r2": round(float(r2_score(y_true, y_pred)), 4) if len(y_true) >= 2 else None,
        "n_samples": int(len(y_true)),
    }


def train_generation() -> dict:
    settings = get_settings()
    daily_df, quality = load_solar_daily_dataset(settings.raw_data_dir)

    settings.processed_data_dir.mkdir(parents=True, exist_ok=True)
    daily_df.drop(columns=["date"]).to_csv(
        settings.processed_data_dir / "solar_daily_plant_kwh.csv", index=False
    )

    usable = daily_df[daily_df["include_in_training"]].copy().reset_index(drop=True)
    unique_dates = sorted(usable["date_str"].unique())
    split_date_idx = int(len(unique_dates) * 0.70)
    cutoff_date = unique_dates[split_date_idx]

    train_df = usable[usable["date_str"] < cutoff_date].copy()
    test_df = usable[usable["date_str"] >= cutoff_date].copy()

    # Full weather RF pipeline (with module temp)
    rf_full = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=300,
                    max_depth=10,
                    min_samples_leaf=3,
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    rf_full.fit(train_df[GENERATION_DAILY_FEATURES], train_df["daily_ac_kwh"])
    pred_full_test = rf_full.predict(test_df[GENERATION_DAILY_FEATURES])

    # Reduced weather RF pipeline (without module temp, typical for weather APIs)
    rf_no_mod = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=300,
                    max_depth=10,
                    min_samples_leaf=3,
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    rf_no_mod.fit(train_df[GENERATION_NO_MODULE_TEMP_FEATURES], train_df["daily_ac_kwh"])
    pred_nomod_test = rf_no_mod.predict(test_df[GENERATION_NO_MODULE_TEMP_FEATURES])

    # Physics-style baseline: k * capacity_kw * daily_irradiation_kwh_m2 (PR fit on train only)
    denom = train_df["installation_capacity_kw"] * train_df["daily_irradiation_kwh_m2"]
    valid_pr = denom > 0
    pr_factor = float(
        np.median(train_df.loc[valid_pr, "daily_ac_kwh"] / denom.loc[valid_pr])
    )
    pr_factor = float(np.clip(pr_factor, 0.50, 1.00))

    pred_physics_test = (
        pr_factor * test_df["installation_capacity_kw"] * test_df["daily_irradiation_kwh_m2"]
    ).to_numpy()

    # Naive mean specific-yield baseline (mean daily kWh/kW fit on train only)
    mean_spec_yield = float(train_df["specific_yield_kwh_per_kw"].mean())
    pred_mean_yield_test = (mean_spec_yield * test_df["installation_capacity_kw"]).to_numpy()

    y_test = test_df["daily_ac_kwh"].to_numpy()
    metrics_rf_full = _reg_metrics(y_test, pred_full_test)
    metrics_rf_nomod = _reg_metrics(y_test, pred_nomod_test)
    metrics_physics = _reg_metrics(y_test, pred_physics_test)
    metrics_mean_yield = _reg_metrics(y_test, pred_mean_yield_test)

    # Specific-yield training summary for conservative fallback at inference time
    ref_daily_irr = float(train_df["daily_irradiation_kwh_m2"].median())
    ref_amb_temp = float(train_df["ambient_temp_mean_c"].median())
    ref_spec_yield_by_plant = (
        train_df.groupby("plant_label")["specific_yield_kwh_per_kw"].mean().round(3).to_dict()
    )
    cap_range = [
        round(float(train_df["installation_capacity_kw"].min()), 2),
        round(float(train_df["installation_capacity_kw"].max()), 2),
    ]

    # Save predictions CSV
    settings.outputs_dir.mkdir(parents=True, exist_ok=True)
    out = usable.copy()
    out["split"] = np.where(out["date_str"] < cutoff_date, "train", "test")
    out["predicted_rf_full_kwh"] = np.round(rf_full.predict(out[GENERATION_DAILY_FEATURES]), 2)
    out["predicted_rf_no_module_temp_kwh"] = np.round(
        rf_no_mod.predict(out[GENERATION_NO_MODULE_TEMP_FEATURES]), 2
    )
    out["baseline_physics_pr_kwh"] = np.round(
        pr_factor * out["installation_capacity_kw"] * out["daily_irradiation_kwh_m2"], 2
    )
    out["baseline_mean_yield_kwh"] = np.round(
        mean_spec_yield * out["installation_capacity_kw"], 2
    )
    out["abs_error_rf_full_kwh"] = np.round(
        (out["daily_ac_kwh"] - out["predicted_rf_full_kwh"]).abs(), 2
    )
    out["unit"] = "kWh/day (per inverter)"
    out["dataset_note"] = "34_day_indian_solar_plants_prototype_not_sunshare_installation"

    keep_cols = [
        "source_row_number",
        "date_str",
        "plant_label",
        "SOURCE_KEY",
        "split",
        "installation_capacity_kw",
        "daily_irradiation_kwh_m2",
        "ambient_temp_mean_c",
        "module_temp_mean_c",
        "daily_ac_kwh",
        "predicted_rf_full_kwh",
        "predicted_rf_no_module_temp_kwh",
        "baseline_physics_pr_kwh",
        "baseline_mean_yield_kwh",
        "abs_error_rf_full_kwh",
        "unit",
        "dataset_note",
    ]
    out[keep_cols].rename(
        columns={"SOURCE_KEY": "source_inverter_key", "daily_ac_kwh": "actual_daily_ac_kwh"}
    ).to_csv(settings.outputs_dir / "generation_predictions.csv", index=False)

    # Save artifact bundle & metadata
    artifact_dir = settings.artifacts_dir / "generation"
    artifact_dir.mkdir(parents=True, exist_ok=True)
    model_version = settings.model_version_tag
    trained_at = datetime.now(timezone.utc).isoformat()

    bundle = {
        "pipeline": rf_full,
        "no_module_temp_pipeline": rf_no_mod,
        "features": GENERATION_DAILY_FEATURES,
        "no_module_temp_features": GENERATION_NO_MODULE_TEMP_FEATURES,
        "performance_ratio_pr": round(pr_factor, 4),
        "mean_specific_yield_kwh_per_kw_day": round(mean_spec_yield, 4),
        "ref_daily_irradiation_kwh_m2": round(ref_daily_irr, 4),
        "ref_ambient_temp_c": round(ref_amb_temp, 2),
        "training_capacity_range_kw": cap_range,
        "model_version": model_version,
        "training_date": trained_at,
        "units": "kWh/day (scaled to kWh/month in API prototype)",
    }
    joblib.dump(bundle, artifact_dir / "generation_model.joblib")

    metadata = {
        "model_name": "SunShare Weather-Based Solar Generation Prediction (Daily Prototype)",
        "model_version": model_version,
        "model_type": "RandomForestRegressor (SimpleImputer Pipeline)",
        "training_dataset": "Plant_1 & Plant_2 Generation + Weather Sensor Data",
        "training_date": trained_at,
        "live_inference_mode": "rf_daily_scaled_monthly_prototype (or physics PR fallback for capacities outside training range)",
        "production_ready": False,
        "ordered_features": GENERATION_DAILY_FEATURES,
        "no_module_temp_features": GENERATION_NO_MODULE_TEMP_FEATURES,
        "units": "AC_POWER in kW -> integrated kWh/day; IRRADIATION assumed kW/m^2 -> kWh/m^2/day; temperatures in deg C",
        "training_capacity_range_kw": cap_range,
        "estimated_performance_ratio_pr": round(pr_factor, 4),
        "mean_specific_yield_kwh_per_kw_day": round(mean_spec_yield, 4),
        "specific_yield_by_plant_train": ref_spec_yield_by_plant,
        "data_quality": quality,
        "split_strategy": (
            f"chronological by date across both plants: train < {cutoff_date} "
            f"({len(train_df)} inverter-days, {split_date_idx} dates); test >= {cutoff_date} "
            f"({len(test_df)} inverter-days, {len(unique_dates) - split_date_idx} dates)"
        ),
        "metrics_test": {
            "rf_full_with_module_temp": metrics_rf_full,
            "rf_without_module_temp": metrics_rf_nomod,
            "baseline_physics_pr": metrics_physics,
            "baseline_mean_specific_yield": metrics_mean_yield,
        },
        "limitations": [
            "Datasets span ONLY 34 days (2020-05-15 to 2020-06-17); zero full-year/seasonal coverage.",
            "Plant 1 DC_POWER is scaled ~10x relative to AC_POWER/DAILY_YIELD; AC_POWER * 0.25h was verified and used instead.",
            "IRRADIATION column has no explicit unit header; kW/m^2 is inferred from peak values (~1.10–1.22).",
            "Plant 2 exhibits 3,774 daytime intervals with AC_POWER==0 (outages/dropouts), excluded from clean training.",
            "Training inverters are utility-scale (~1,100–1,400 kW proxy); small residential rooftops (e.g., 3–10 kW) extrapolate outside tree capacity range and automatically use the physics PR fallback!",
            "Weather forecasts have limited horizons and cannot accurately forecast an entire future month.",
        ],
    }
    (artifact_dir / "model_metadata.json").write_text(
        json.dumps(metadata, indent=2), encoding="utf-8"
    )

    print(
        f"[Generation] Done. Test MAE (kWh/day/inv): RF-full={metrics_rf_full['mae_kwh']} | "
        f"RF-nomod={metrics_rf_nomod['mae_kwh']} | Physics-PR={metrics_physics['mae_kwh']} | "
        f"Mean-yield={metrics_mean_yield['mae_kwh']}"
    )
    print(
        f"[Generation] Test R2: RF-full={metrics_rf_full['r2']} | "
        f"RF-nomod={metrics_rf_nomod['r2']} | Physics-PR={metrics_physics['r2']} | "
        f"PR={pr_factor:.3f}, inv cap range={cap_range} kW"
    )
    return metadata


if __name__ == "__main__":
    train_generation()
