"""Train Model 2 — Monthly Consumption Prediction (RandomForestRegressor prototype).

Dataset: household_power_consumption.txt(.zip) — single household, 1-min kW -> monthly kWh.
- Proper power->energy conversion: Global_active_power (kW) / 60.0 = kWh/min.
- Missing minutes ('?') NEVER replaced with zero.
- Incomplete boundary months (2006-12, 2010-11) excluded from training/eval and logged.
- Strictly past-only lag/rolling features (shifted by >= 1 month).
- Chronological test holdout (2010-01 to 2010-10 = 10 months) compared against:
    * last-month naive baseline
    * seasonal-naive (same month previous year) baseline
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
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from app.config import get_settings
from app.preprocessing.consumption_preprocessing import (
    CONSUMPTION_MODEL_FEATURES,
    CONSUMPTION_SHORT_FEATURES,
    aggregate_household_monthly,
    build_monthly_lag_features,
)

RANDOM_STATE = 42
TEST_START_YM = "2010-01"


def _reg_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "mae_kwh": round(float(mean_absolute_error(y_true, y_pred)), 3),
        "rmse_kwh": round(float(root_mean_squared_error(y_true, y_pred)), 3),
        "r2": round(float(r2_score(y_true, y_pred)), 4) if len(y_true) >= 2 else None,
        "n_samples": int(len(y_true)),
    }


def train_consumption() -> dict:
    settings = get_settings()
    monthly_df, quality = aggregate_household_monthly(settings.raw_data_dir)

    settings.processed_data_dir.mkdir(parents=True, exist_ok=True)
    monthly_df.to_csv(settings.processed_data_dir / "household_monthly_kwh.csv", index=False)

    # Keep only usable interior months for lag construction & supervised modeling
    usable = monthly_df[monthly_df["include_in_training"]].copy().reset_index(drop=True)
    feat_df = build_monthly_lag_features(usable, target_col="estimated_monthly_kwh")

    # Primary seasonal model (requires prev_year_same_month_kwh)
    seasonal_data = feat_df.dropna(subset=CONSUMPTION_MODEL_FEATURES + ["estimated_monthly_kwh"]).copy()
    train_s = seasonal_data[seasonal_data["year_month_str"] < TEST_START_YM]
    test_s = seasonal_data[seasonal_data["year_month_str"] >= TEST_START_YM]

    rf_seasonal = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=300,
                    max_depth=6,
                    min_samples_leaf=2,
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    rf_seasonal.fit(train_s[CONSUMPTION_MODEL_FEATURES], train_s["estimated_monthly_kwh"])
    pred_test_s = rf_seasonal.predict(test_s[CONSUMPTION_MODEL_FEATURES])

    # Short-history RF model (3-11 months history; no prev_year_same_month required)
    short_data = feat_df.dropna(subset=CONSUMPTION_SHORT_FEATURES + ["estimated_monthly_kwh"]).copy()
    train_sh = short_data[short_data["year_month_str"] < TEST_START_YM]
    test_sh = short_data[short_data["year_month_str"] >= TEST_START_YM]

    rf_short = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=300,
                    max_depth=6,
                    min_samples_leaf=2,
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    rf_short.fit(train_sh[CONSUMPTION_SHORT_FEATURES], train_sh["estimated_monthly_kwh"])
    pred_test_sh = rf_short.predict(test_sh[CONSUMPTION_SHORT_FEATURES])

    y_test = test_s["estimated_monthly_kwh"].to_numpy()
    last_month_pred = test_s["lag_1_month_kwh"].to_numpy()
    seasonal_naive_pred = test_s["prev_year_same_month_kwh"].to_numpy()

    metrics_rf_seasonal = _reg_metrics(y_test, pred_test_s)
    metrics_rf_short = _reg_metrics(test_sh["estimated_monthly_kwh"].to_numpy(), pred_test_sh)
    metrics_last_month = _reg_metrics(y_test, last_month_pred)
    metrics_seasonal_naive = _reg_metrics(y_test, seasonal_naive_pred)

    # Save predictions CSV (both train in-sample reference and true chronological test holdout)
    settings.outputs_dir.mkdir(parents=True, exist_ok=True)
    out_rows = seasonal_data.copy()
    out_rows["split"] = np.where(out_rows["year_month_str"] < TEST_START_YM, "train", "test")
    out_rows["predicted_rf_seasonal_kwh"] = np.round(
        rf_seasonal.predict(out_rows[CONSUMPTION_MODEL_FEATURES]), 2
    )
    out_rows["predicted_rf_short_kwh"] = np.round(
        rf_short.predict(out_rows[CONSUMPTION_SHORT_FEATURES]), 2
    )
    out_rows["baseline_last_month_kwh"] = np.round(out_rows["lag_1_month_kwh"], 2)
    out_rows["baseline_seasonal_naive_kwh"] = np.round(out_rows["prev_year_same_month_kwh"], 2)
    out_rows["abs_error_rf_seasonal_kwh"] = np.round(
        (out_rows["estimated_monthly_kwh"] - out_rows["predicted_rf_seasonal_kwh"]).abs(), 2
    )
    out_rows["unit"] = "kWh/month"
    out_rows["dataset_note"] = "single_household_uci_prototype_not_sunshare_customer"

    keep_cols = [
        "source_row_number",
        "year_month_str",
        "split",
        "coverage_pct",
        "quality_flag",
        "observed_energy_kwh",
        "estimated_monthly_kwh",
        "predicted_rf_seasonal_kwh",
        "predicted_rf_short_kwh",
        "baseline_last_month_kwh",
        "baseline_seasonal_naive_kwh",
        "abs_error_rf_seasonal_kwh",
        "unit",
        "dataset_note",
    ]
    out_rows[keep_cols].rename(
        columns={"year_month_str": "prediction_period", "estimated_monthly_kwh": "actual_monthly_kwh"}
    ).to_csv(settings.outputs_dir / "consumption_predictions.csv", index=False)

    # Compute residual std on test set as informative uncertainty reference (not a guaranteed CI)
    test_resid_std = float(np.std(y_test - pred_test_s, ddof=1))

    # Save artifact bundle & metadata
    artifact_dir = settings.artifacts_dir / "consumption"
    artifact_dir.mkdir(parents=True, exist_ok=True)
    model_version = settings.model_version_tag
    trained_at = datetime.now(timezone.utc).isoformat()

    bundle = {
        "pipeline": rf_seasonal,
        "short_history_pipeline": rf_short,
        "features": CONSUMPTION_MODEL_FEATURES,
        "short_features": CONSUMPTION_SHORT_FEATURES,
        "test_residual_std_kwh": round(test_resid_std, 2),
        "model_version": model_version,
        "training_date": trained_at,
        "units": "kWh/month",
    }
    joblib.dump(bundle, artifact_dir / "consumption_model.joblib")

    metadata = {
        "model_name": "SunShare Monthly Consumption Prediction (Prototype)",
        "model_version": model_version,
        "model_type": "RandomForestRegressor (SimpleImputer Pipeline)",
        "training_dataset": quality["source"],
        "training_date": trained_at,
        "live_inference_mode": "rf_monthly_model_with_history_mean_fallback",
        "production_ready": False,
        "ordered_features": CONSUMPTION_MODEL_FEATURES,
        "short_history_features": CONSUMPTION_SHORT_FEATURES,
        "units": "kWh/month",
        "expected_input_range": {
            "monthly_kwh": [0.0, 100000.0],
            "month_number": [1, 12],
        },
        "data_quality": quality,
        "split_strategy": (
            f"chronological holdout: seasonal RF trained on {train_s['year_month_str'].min()}.."
            f"{train_s['year_month_str'].max()} ({len(train_s)} months); short RF trained on "
            f"{train_sh['year_month_str'].min()}..{train_sh['year_month_str'].max()} ({len(train_sh)} months); "
            f"both evaluated on {test_s['year_month_str'].min()}..{test_s['year_month_str'].max()} ({len(test_s)} months)"
        ),
        "metrics_test": {
            "rf_seasonal": metrics_rf_seasonal,
            "rf_short_history": metrics_rf_short,
            "baseline_last_month_naive": metrics_last_month,
            "baseline_seasonal_naive": metrics_seasonal_naive,
        },
        "limitations": [
            "Trained on ONE single household (Sceaux, France, 2007–2010), NOT multiple Indian community households.",
            "Small monthly sample count (46 usable interior months; 34 seasonal lag rows; 10-month test holdout).",
            "No outdoor weather/temperature features are present in this dataset.",
            "Single-household split avoids household-ID leakage, but cross-household generalization is untested.",
            "Users with < 3 months of approved SunShare history fall back to their simple mean, not a seasonal model.",
        ],
    }
    (artifact_dir / "model_metadata.json").write_text(
        json.dumps(metadata, indent=2), encoding="utf-8"
    )

    print(
        f"[Consumption] Done. Test MAE (kWh): RF-seasonal={metrics_rf_seasonal['mae_kwh']} | "
        f"RF-short={metrics_rf_short['mae_kwh']} | Last-month={metrics_last_month['mae_kwh']} | "
        f"Seasonal-naive={metrics_seasonal_naive['mae_kwh']}"
    )
    print(
        f"[Consumption] Test R2: RF-seasonal={metrics_rf_seasonal['r2']} | "
        f"RF-short={metrics_rf_short['r2']} | Seasonal-naive={metrics_seasonal_naive['r2']}"
    )
    return metadata


if __name__ == "__main__":
    train_consumption()
