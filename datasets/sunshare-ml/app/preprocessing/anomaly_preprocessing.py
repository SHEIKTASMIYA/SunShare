"""Preprocessing utilities for Model 1 (Anomaly Detection).

IMPORTANT:
- `smart_meter_data.csv` contains 30-minute normalized (0..1, unitless) intervals.
- That research dataset MUST NOT be fed directly with raw SunShare monthly kWh values.
- This module strictly separates:
  1) interval feature engineering for the Isolation Forest research model
  2) monthly feature preparation for SunShare's statistical fallback detector
"""

from __future__ import annotations

import pandas as pd
import numpy as np

INTERVAL_NUMERIC_FEATURES = [
    "Electricity_Consumed",
    "Temperature",
    "Humidity",
    "Wind_Speed",
    "Avg_Past_Consumption",
]

INTERVAL_DERIVED_FEATURES = [
    "consumption_minus_past_avg",
    "consumption_abs_dev_from_past",
    "consumption_ratio_to_past",
    "hour_sin",
    "hour_cos",
]

INTERVAL_MODEL_FEATURES = INTERVAL_NUMERIC_FEATURES + INTERVAL_DERIVED_FEATURES


def load_smart_meter_raw(path: str) -> pd.DataFrame:
    """Load raw smart_meter_data.csv without modifying labels or dropping rows silently."""
    df = pd.read_csv(path)
    df["Timestamp"] = pd.to_datetime(df["Timestamp"])
    df = df.sort_values("Timestamp").reset_index(drop=True)
    return df


def build_interval_features(df: pd.DataFrame) -> pd.DataFrame:
    """Build leakage-free interval features for Isolation Forest.

    Ground-truth `Anomaly_Label` is NEVER included in the returned feature matrix.
    """
    out = pd.DataFrame(index=df.index)
    for col in INTERVAL_NUMERIC_FEATURES:
        out[col] = pd.to_numeric(df[col], errors="coerce")

    eps = 1e-3
    out["consumption_minus_past_avg"] = out["Electricity_Consumed"] - out["Avg_Past_Consumption"]
    out["consumption_abs_dev_from_past"] = out["consumption_minus_past_avg"].abs()
    out["consumption_ratio_to_past"] = out["Electricity_Consumed"] / (out["Avg_Past_Consumption"] + eps)

    if "Timestamp" in df.columns:
        ts = pd.to_datetime(df["Timestamp"])
        hour_frac = ts.dt.hour + ts.dt.minute / 60.0
    else:
        hour_frac = pd.Series(np.zeros(len(df)), index=df.index)

    out["hour_sin"] = np.sin(2.0 * np.pi * hour_frac / 24.0)
    out["hour_cos"] = np.cos(2.0 * np.pi * hour_frac / 24.0)

    return out[INTERVAL_MODEL_FEATURES]


def extract_binary_labels(df: pd.DataFrame) -> np.ndarray:
    """Map Anomaly_Label strictly for offline evaluation (1 = Abnormal, 0 = Normal)."""
    if "Anomaly_Label" not in df.columns:
        raise ValueError("Expected 'Anomaly_Label' column for evaluation.")
    mapping = {"Normal": 0, "Abnormal": 1}
    labels = df["Anomaly_Label"].map(mapping)
    if labels.isna().any():
        unknown = df.loc[labels.isna(), "Anomaly_Label"].unique().tolist()
        raise ValueError(f"Unexpected Anomaly_Label values: {unknown}")
    return labels.astype(int).to_numpy()
