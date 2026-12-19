"""Preprocessing utilities for Model 2 (Monthly Consumption Prediction).

Dataset: household_power_consumption.txt (UCI Individual Household Electric Power Consumption)
- Sampling interval: 1 minute
- Global_active_power unit: kW (1-minute average power)
- Energy conversion: kWh per minute = Global_active_power / 60.0
- Sub_metering_1/2/3 units: Wh per minute -> kWh = value / 1000.0
- Missing values: represented as '?' in raw file; NEVER replaced with zero.
"""

from __future__ import annotations

import zipfile
from pathlib import Path
from typing import Tuple

import numpy as np
import pandas as pd

CONSUMPTION_MODEL_FEATURES = [
    "lag_1_month_kwh",
    "lag_2_months_kwh",
    "lag_3_months_kwh",
    "rolling_3_month_mean_kwh",
    "rolling_3_month_std_kwh",
    "month_sin",
    "month_cos",
    "month_number",
    "days_in_month",
    "prev_year_same_month_kwh",
]

# Reduced feature set when seasonal (12-month) history is unavailable.
CONSUMPTION_SHORT_FEATURES = [
    "lag_1_month_kwh",
    "lag_2_months_kwh",
    "lag_3_months_kwh",
    "rolling_3_month_mean_kwh",
    "month_sin",
    "month_cos",
    "month_number",
    "days_in_month",
]

MIN_COVERAGE_PCT_FOR_TRAINING = 80.0


def _open_household_stream(raw_dir: Path):
    txt_path = raw_dir / "household_power_consumption.txt"
    zip_path = raw_dir / "household_power_consumption.txt.zip"
    if txt_path.exists():
        return open(txt_path, "rb"), None, txt_path.name
    if zip_path.exists():
        zf = zipfile.ZipFile(zip_path)
        member = zf.namelist()[0]
        return zf.open(member), zf, f"{zip_path.name}:{member}"
    raise FileNotFoundError(
        f"household_power_consumption.txt(.zip) not found in {raw_dir}"
    )


def aggregate_household_monthly(
    raw_dir: Path,
    min_coverage_pct: float = MIN_COVERAGE_PCT_FOR_TRAINING,
) -> Tuple[pd.DataFrame, dict]:
    """Load 1-minute household kW data and aggregate strictly to monthly kWh.

    Returns (monthly_df, quality_summary).
    Incomplete boundary months (2006-12, 2010-11) are flagged and excluded from
    training while remaining transparently recorded in the CSV output.
    """
    stream, zf, source_desc = _open_household_stream(raw_dir)
    try:
        df = pd.read_csv(
            stream,
            sep=";",
            na_values=["?", "nan", ""],
            low_memory=False,
        )
    finally:
        stream.close()
        if zf is not None:
            zf.close()

    raw_rows = len(df)
    exact_dupes = int(df.duplicated().sum())
    df["timestamp"] = pd.to_datetime(
        df["Date"] + " " + df["Time"], format="%d/%m/%Y %H:%M:%S"
    )
    missing_power = int(df["Global_active_power"].isna().sum())

    # Convert instantaneous kW (1-min avg) to kWh per 1-minute interval.
    df["energy_kwh_min"] = df["Global_active_power"] / 60.0
    df["sub1_kwh"] = df["Sub_metering_1"] / 1000.0
    df["sub2_kwh"] = df["Sub_metering_2"] / 1000.0
    df["sub3_kwh"] = df["Sub_metering_3"] / 1000.0
    df["year_month"] = df["timestamp"].dt.to_period("M")

    # Note: min_count=1 ensures months with all-missing values stay NaN, never 0.
    monthly = df.groupby("year_month").agg(
        total_rows=("Global_active_power", "size"),
        observed_minutes=("Global_active_power", "count"),
        missing_minutes=("Global_active_power", lambda s: int(s.isna().sum())),
        observed_energy_kwh=("energy_kwh_min", lambda s: s.sum(min_count=1)),
        mean_power_kw=("Global_active_power", "mean"),
        peak_power_kw=("Global_active_power", "max"),
        mean_voltage_v=("Voltage", "mean"),
        sub1_observed_kwh=("sub1_kwh", lambda s: s.sum(min_count=1)),
        sub2_observed_kwh=("sub2_kwh", lambda s: s.sum(min_count=1)),
        sub3_observed_kwh=("sub3_kwh", lambda s: s.sum(min_count=1)),
    )

    monthly["days_in_month"] = monthly.index.days_in_month
    monthly["expected_minutes"] = monthly["days_in_month"] * 1440
    monthly["coverage_pct"] = (
        monthly["observed_minutes"] / monthly["expected_minutes"] * 100.0
    ).round(3)

    # Full-month equivalent kWh assuming missing minutes follow the observed monthly mean power.
    # Only computed when coverage >= min_coverage_pct; otherwise left NaN.
    monthly["estimated_monthly_kwh"] = np.where(
        monthly["coverage_pct"] >= min_coverage_pct,
        monthly["mean_power_kw"] * monthly["days_in_month"] * 24.0,
        np.nan,
    )

    monthly = monthly.reset_index()
    monthly["year_month_str"] = monthly["year_month"].astype(str)
    monthly["year"] = monthly["year_month"].dt.year
    monthly["month_number"] = monthly["year_month"].dt.month

    # Flag boundary partial months explicitly (2006-12 starts Dec 16; 2010-11 ends Nov 26).
    first_ym = monthly["year_month_str"].iloc[0]
    last_ym = monthly["year_month_str"].iloc[-1]

    def _quality_flag(row: pd.Series) -> str:
        if row["year_month_str"] in {first_ym, last_ym}:
            return "excluded_boundary_partial"
        if row["coverage_pct"] < min_coverage_pct:
            return "excluded_low_coverage"
        if row["coverage_pct"] < 90.0:
            return "usable_with_gap_scaled"
        return "usable_complete"

    monthly["quality_flag"] = monthly.apply(_quality_flag, axis=1)
    monthly["include_in_training"] = monthly["quality_flag"].isin(
        {"usable_complete", "usable_with_gap_scaled"}
    )
    monthly["source_row_number"] = np.arange(1, len(monthly) + 1)

    quality = {
        "source": source_desc,
        "raw_rows": raw_rows,
        "exact_duplicates": exact_dupes,
        "missing_power_rows": missing_power,
        "missing_power_pct": round(missing_power / raw_rows * 100.0, 3),
        "date_start": str(df["timestamp"].min()),
        "date_end": str(df["timestamp"].max()),
        "distinct_households": 1,
        "total_calendar_months": len(monthly),
        "usable_months": int(monthly["include_in_training"].sum()),
        "excluded_months": monthly.loc[~monthly["include_in_training"], "year_month_str"].tolist(),
        "gap_scaled_months": monthly.loc[
            monthly["quality_flag"] == "usable_with_gap_scaled", "year_month_str"
        ].tolist(),
    }

    return monthly.drop(columns=["year_month"]), quality


def build_monthly_lag_features(
    monthly_df: pd.DataFrame,
    target_col: str = "estimated_monthly_kwh",
) -> pd.DataFrame:
    """Create strictly past-only lag and rolling features for monthly consumption.

    All lag/rolling values are shifted by >= 1 month so no future or current-month
    target information leaks into the features.
    """
    df = monthly_df.copy().sort_values("year_month_str").reset_index(drop=True)
    y = df[target_col].astype(float)

    df["lag_1_month_kwh"] = y.shift(1)
    df["lag_2_months_kwh"] = y.shift(2)
    df["lag_3_months_kwh"] = y.shift(3)
    df["rolling_3_month_mean_kwh"] = y.shift(1).rolling(window=3, min_periods=3).mean()
    df["rolling_3_month_std_kwh"] = y.shift(1).rolling(window=3, min_periods=3).std(ddof=1)
    df["prev_year_same_month_kwh"] = y.shift(12)

    df["month_sin"] = np.sin(2.0 * np.pi * df["month_number"] / 12.0)
    df["month_cos"] = np.cos(2.0 * np.pi * df["month_number"] / 12.0)
    return df


def build_single_prediction_features(
    history_kwh: list[float],
    target_month: int,
    target_year: int,
    prev_year_same_month_kwh: float | None = None,
) -> dict:
    """Build live inference feature dictionary from chronological approved monthly kWh history.

    `history_kwh` must be ordered oldest -> most recent approved month BEFORE target period.
    """
    import calendar

    days_in_month = calendar.monthrange(target_year, target_month)[1]
    clean = [float(v) for v in history_kwh if v is not None and np.isfinite(v)]
    if len(clean) < 3:
        raise ValueError("At least 3 monthly readings are required to build lag features.")

    lag_1 = clean[-1]
    lag_2 = clean[-2]
    lag_3 = clean[-3]
    roll_mean = float(np.mean(clean[-3:]))
    roll_std = float(np.std(clean[-3:], ddof=1))

    if prev_year_same_month_kwh is None and len(clean) >= 12:
        prev_year_same_month_kwh = clean[-12]

    return {
        "lag_1_month_kwh": lag_1,
        "lag_2_months_kwh": lag_2,
        "lag_3_months_kwh": lag_3,
        "rolling_3_month_mean_kwh": roll_mean,
        "rolling_3_month_std_kwh": roll_std,
        "month_sin": float(np.sin(2.0 * np.pi * target_month / 12.0)),
        "month_cos": float(np.cos(2.0 * np.pi * target_month / 12.0)),
        "month_number": float(target_month),
        "days_in_month": float(days_in_month),
        "prev_year_same_month_kwh": (
            float(prev_year_same_month_kwh) if prev_year_same_month_kwh is not None else np.nan
        ),
    }
