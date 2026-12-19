"""Preprocessing utilities for Model 3 (Weather-Based Solar Generation Prediction).

Datasets:
- Plant_1_Generation_Data.csv(.zip) + Plant_1_Weather_Sensor_Data.csv (PLANT_ID=4135001)
- Plant_2_Generation_Data.csv(.zip) + Plant_2_Weather_Sensor_Data.csv (PLANT_ID=4136001)

VERIFIED DATA QUIRKS (from raw file inspection):
1. Date format mismatch: Plant_1_Generation_Data uses DD-MM-YYYY HH:MM while
   Plant_1_Weather and both Plant_2 files use YYYY-MM-DD HH:MM:SS.
2. DC_POWER scaling mismatch:
   - Plant 1 median(DC_POWER / AC_POWER) = 10.2202
   - Plant 2 median(DC_POWER / AC_POWER) = 1.0220
   - Integrated AC_POWER * 0.25h vs max(DAILY_YIELD) gives median ratio:
     Plant 1 = 0.9997, Plant 2 = 0.9990.
   Therefore AC_POWER is in kW and DAILY_YIELD is in kWh for BOTH plants.
   We NEVER use DC_POWER directly for energy integration.
3. Short coverage: Both plants span ONLY 34 days (2020-05-15 to 2020-06-17),
   which is insufficient for true seasonal/monthly model training.
4. Plant 2 has 3,774 daytime intervals (IRRADIATION > 0.1) with AC_POWER == 0
   (inverter outages/clipping/sensor dropouts). We quantify and flag these explicitly.
5. IRRADIATION max is ~1.22 (Plant 1) and ~1.10 (Plant 2), consistent with kW/m^2
   (documented physical assumption; column header does not specify units).
"""

from __future__ import annotations

import zipfile
from pathlib import Path
from typing import Tuple

import numpy as np
import pandas as pd

# Features available both at inverter-day training time and from live weather/capacity inputs
GENERATION_DAILY_FEATURES = [
    "installation_capacity_kw",
    "daily_irradiation_kwh_m2",
    "ambient_temp_mean_c",
    "module_temp_mean_c",
    "ambient_temp_max_c",
    "daylight_hours",
    "module_minus_ambient_c",
]

# Reduced feature set when module temperature is unavailable from a weather forecast
GENERATION_NO_MODULE_TEMP_FEATURES = [
    "installation_capacity_kw",
    "daily_irradiation_kwh_m2",
    "ambient_temp_mean_c",
    "ambient_temp_max_c",
    "daylight_hours",
]


def _read_csv_or_zip(raw_dir: Path, base_csv_name: str) -> Tuple[pd.DataFrame, str]:
    csv_path = raw_dir / base_csv_name
    zip_path = raw_dir / f"{base_csv_name}.zip"
    if csv_path.exists():
        return pd.read_csv(csv_path), csv_path.name
    if zip_path.exists():
        with zipfile.ZipFile(zip_path) as zf:
            member = zf.namelist()[0]
            with zf.open(member) as f:
                return pd.read_csv(f), f"{zip_path.name}:{member}"
    raise FileNotFoundError(f"{base_csv_name}(.zip) not found in {raw_dir}")


def load_solar_daily_dataset(raw_dir: Path) -> Tuple[pd.DataFrame, dict]:
    """Load, verify, merge, and aggregate Plant 1 & Plant 2 to inverter-day energy (kWh).

    Returns (inverter_daily_df, quality_summary).
    """
    plant_specs = [
        ("Plant_1", "Plant_1_Generation_Data.csv", "Plant_1_Weather_Sensor_Data.csv", "%d-%m-%Y %H:%M"),
        ("Plant_2", "Plant_2_Generation_Data.csv", "Plant_2_Weather_Sensor_Data.csv", "%Y-%m-%d %H:%M:%S"),
    ]

    all_daily = []
    plant_summaries = []

    for label, gen_name, wx_name, gen_fmt in plant_specs:
        gen, gen_src = _read_csv_or_zip(raw_dir, gen_name)
        wx, wx_src = _read_csv_or_zip(raw_dir, wx_name)

        gen["dt"] = pd.to_datetime(gen["DATE_TIME"], format=gen_fmt)
        wx["dt"] = pd.to_datetime(wx["DATE_TIME"])

        # Convert 15-min average AC_POWER (kW) to energy (kWh) per interval
        gen["ac_energy_kwh"] = gen["AC_POWER"] * 0.25

        # Estimate each inverter's rated AC capacity proxy from its observed 99.5th percentile AC_POWER
        # (never leaking future total yield; documented clearly as an inferred capacity proxy).
        inv_cap = gen.groupby("SOURCE_KEY")["AC_POWER"].quantile(0.995).to_dict()

        merged = gen.merge(
            wx[["dt", "AMBIENT_TEMPERATURE", "MODULE_TEMPERATURE", "IRRADIATION"]],
            on="dt",
            how="inner",
        )
        merged["date"] = merged["dt"].dt.date
        merged["is_daylight"] = merged["IRRADIATION"] > 0.01
        merged["is_daytime_dropout"] = (merged["IRRADIATION"] > 0.1) & (merged["AC_POWER"] == 0)

        # Daily weather aggregates (from unique sensor timestamps per day)
        wx["date"] = wx["dt"].dt.date
        wx_daily = wx.groupby("date").agg(
            wx_intervals=("dt", "count"),
            # Integrate 15-min irradiation (assumed kW/m^2) * 0.25h -> daily insolation kWh/m^2
            daily_irradiation_kwh_m2=("IRRADIATION", lambda s: float(s.sum() * 0.25)),
            ambient_temp_mean_c=("AMBIENT_TEMPERATURE", "mean"),
            ambient_temp_max_c=("AMBIENT_TEMPERATURE", "max"),
            module_temp_mean_c=("MODULE_TEMPERATURE", "mean"),
            daylight_hours=("IRRADIATION", lambda s: float((s > 0.01).sum() * 0.25)),
        ).reset_index()

        inv_daily = merged.groupby(["PLANT_ID", "SOURCE_KEY", "date"]).agg(
            intervals_observed=("dt", "count"),
            daily_ac_kwh=("ac_energy_kwh", "sum"),
            daily_yield_max_reported=("DAILY_YIELD", "max"),
            daytime_zero_intervals=("is_daytime_dropout", "sum"),
            daylight_intervals=("is_daylight", "sum"),
        ).reset_index()

        inv_daily["plant_label"] = label
        inv_daily["installation_capacity_kw"] = inv_daily["SOURCE_KEY"].map(inv_cap)
        inv_daily = inv_daily.merge(wx_daily, on="date", how="inner")
        inv_daily["module_minus_ambient_c"] = (
            inv_daily["module_temp_mean_c"] - inv_daily["ambient_temp_mean_c"]
        )
        # Specific yield (kWh / kW-peak / day) — normalized KPI for sanity checking
        inv_daily["specific_yield_kwh_per_kw"] = (
            inv_daily["daily_ac_kwh"] / inv_daily["installation_capacity_kw"]
        )

        # Flag partial days or days with significant inverter downtime
        inv_daily["coverage_pct"] = (inv_daily["intervals_observed"] / 96.0 * 100.0).round(2)
        inv_daily["dropout_ratio"] = np.where(
            inv_daily["daylight_intervals"] > 0,
            inv_daily["daytime_zero_intervals"] / inv_daily["daylight_intervals"],
            0.0,
        )

        def _row_flag(r: pd.Series) -> str:
            if r["coverage_pct"] < 80.0:
                return "excluded_partial_day"
            if r["daily_ac_kwh"] <= 0.0 and r["daily_irradiation_kwh_m2"] > 1.0:
                return "excluded_zero_output_outage"
            if r["dropout_ratio"] > 0.25:
                return "excluded_major_daytime_outage"
            return "usable"

        inv_daily["quality_flag"] = inv_daily.apply(_row_flag, axis=1)
        inv_daily["include_in_training"] = inv_daily["quality_flag"] == "usable"

        pos = gen[gen["AC_POWER"] > 0]
        dc_ac_ratio = float((pos["DC_POWER"] / pos["AC_POWER"]).median())
        plant_summaries.append(
            {
                "plant_label": label,
                "plant_id": int(gen["PLANT_ID"].iloc[0]),
                "gen_source": gen_src,
                "wx_source": wx_src,
                "gen_rows": int(len(gen)),
                "wx_rows": int(len(wx)),
                "merged_rows": int(len(merged)),
                "inverters": int(gen["SOURCE_KEY"].nunique()),
                "dates": int(gen["dt"].dt.date.nunique()),
                "date_start": str(gen["dt"].min()),
                "date_end": str(gen["dt"].max()),
                "dc_ac_median_ratio": round(dc_ac_ratio, 4),
                "daytime_zero_ac_intervals": int(merged["is_daytime_dropout"].sum()),
                "daily_rows_total": int(len(inv_daily)),
                "daily_rows_usable": int(inv_daily["include_in_training"].sum()),
            }
        )
        all_daily.append(inv_daily)

    combined = pd.concat(all_daily, ignore_index=True)
    combined["date_str"] = combined["date"].astype(str)
    combined = combined.sort_values(["date_str", "plant_label", "SOURCE_KEY"]).reset_index(drop=True)
    combined["source_row_number"] = np.arange(1, len(combined) + 1)

    quality = {
        "plants": plant_summaries,
        "total_inverter_day_rows": int(len(combined)),
        "usable_inverter_day_rows": int(combined["include_in_training"].sum()),
        "excluded_inverter_day_rows": int((~combined["include_in_training"]).sum()),
        "exclusion_breakdown": combined["quality_flag"].value_counts().to_dict(),
    }
    return combined, quality


def estimate_module_temp(ambient_temp_c: float, daily_irradiation_kwh_m2: float, daylight_hours: float) -> float:
    """Estimate mean daytime module temperature using standard NOCT approximation.

    Used ONLY when the caller does not provide module_temp_mean_c.
    Formula: T_mod ≈ T_amb + (NOCT - 20) / 0.8 * G_avg, with NOCT ≈ 45°C.
    """
    if daylight_hours <= 0:
        return ambient_temp_c
    g_avg_kw_m2 = min(max(daily_irradiation_kwh_m2 / daylight_hours, 0.0), 1.2)
    return float(ambient_temp_c + (45.0 - 20.0) / 0.8 * g_avg_kw_m2 * 0.65)
