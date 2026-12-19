# SunShare ML Service — Four-Model AI/ML Package

Complete, runnable Python FastAPI ML service package for **SunShare** (community renewable-energy information and coordination platform), ready for integration by Google Antigravity with an existing **React + Java Spring Boot + MySQL (JdbcTemplate) + MongoDB** stack.

> **Platform Boundary:** SunShare records solar generation and consumption, validates readings through coordinator approval, displays analytics, and identifies informational opportunities. It does **NOT** physically transfer electricity, trade electricity, control the grid, or guarantee bill/carbon savings.
>
> **Architecture:** `React` → `Spring Boot (Auth, Ownership, APPROVED JDBC filter)` → `Python FastAPI ML Service`. React must **NOT** call Python directly.

---

## Feature & Readiness Summary

| # | Feature | Assigned Dataset | Trained Model | Live SunShare Monthly API Mode | Status |
|---|---------|------------------|---------------|--------------------------------|--------|
| 1 | Anomaly Detection | `smart_meter_data.csv` (5,000 × 30-min, normalized `[0,1]`) | `IsolationForest` (RobustScaler pipeline) | `monthly_statistical_fallback` (modified z-score + physical capacity bounds; research IForest exposed separately at `/ml/anomaly/detect-interval-research`) | **Prototype** (`production_ready: false`) |
| 2 | Monthly Consumption Prediction | `household_power_consumption.txt.zip` (2,075,259 × 1-min kW, 1 French household) | `RandomForestRegressor` (seasonal + short-history pipelines) | `rf_seasonal_monthly_prototype` / `rf_short_history_monthly_prototype` / `history_mean_fallback` | **Prototype** (`production_ready: false`) |
| 3 | Weather-Based Solar Generation Prediction | `Plant_1` & `Plant_2` Generation + Weather (34 days, May–June 2020, 44 inverters) | `RandomForestRegressor` (daily inverter-level kWh, full + no-module-temp) | `rf_daily_scaled_monthly_prototype` (utility range) / `rf_specific_yield_scaled_prototype` (residential rooftop) / `capacity_factor_fallback` | **Prototype** (`production_ready: false`) |
| 4 | Energy-Saving Recommendations | `HomeC.csv.zip` (503,910 valid rows; reference scenarios only) | Transparent hybrid rule engine (`artifacts/recommendations/recommendation_rules.json`) | `rule_based_with_ml_outputs` | **Rule-based Ready** (consumes Models 1–3 + approved history) |

---

## Verified Dataset Quality & Cleaning Findings

Full table: [`outputs/dataset_quality_report.csv`](outputs/dataset_quality_report.csv).

1. **`smart_meter_data.csv`** — 5,000 rows, 0 nulls, 0 dupes, 30-min intervals (`2024-01-01` to `2024-04-14`). All 5 numeric columns are **unitless min-max normalized `[0,1]`**. `Anomaly_Label` (`Normal`: 4,750 / 95%, `Abnormal`: 250 / 5%) is **never** used as an Isolation Forest input feature.
2. **`household_power_consumption.txt.zip`** — 2,075,259 rows, 1-min sampling (`2006-12-16` to `2010-11-26`), 25,979 missing power rows (`1.25%`). Converted **kW → kWh/min** via `/ 60.0` (`Sub_metering` Wh → kWh via `/ 1000.0`). Excluded incomplete boundary months `2006-12` (49.3% coverage) and `2010-11` (86.3% truncated at Nov 26). Interior gap month `2010-08` (83.8% coverage) scaled from mean power and flagged `usable_with_gap_scaled`. Missing values were **never** replaced with zero.
3. **`Plant_1` & `Plant_2` Generation + Weather** — **34 days only** (`2020-05-15` to `2020-06-17`), 15-min intervals, 22 inverters/plant.
   - Fixed `Plant_1` generation date format (`DD-MM-YYYY HH:MM`) vs `YYYY-MM-DD HH:MM:SS` in other files.
   - Caught **10× `DC_POWER` scaling artifact** in Plant 1 (`DC/AC = 10.22` vs Plant 2 `1.02`). Verified `AC_POWER * 0.25h` against `DAILY_YIELD` (`median ratio`: **0.9997** Plant 1, **0.9990** Plant 2) and used `AC_POWER` exclusively.
   - Flagged & excluded Plant 2 major daytime outages (`3,774` daytime intervals with `AC_POWER == 0`, vs `63` in Plant 1). Kept **1,212 / 1,464** clean inverter-days.
   - `IRRADIATION` has no explicit unit header; `kW/m²` is inferred from physical range (max ~1.10–1.22).
   - Training inverter capacities are utility-scale (`1,000–1,324 kW` 99.5th-pct AC proxy; median `daily_ac / (AC_cap × GHI)` = 1.037–1.053 due to DC/AC inverter loading ratio > 1). Residential rooftops automatically use DC-adjusted specific yield (`÷ 1.28`) blended with conservative `PR = 0.78`.
4. **`HomeC.csv.zip`** — 503,911 rows; dropped **1 malformed trailing row** (`time = '\'`), coerced **58 literal `'cloudCover'` strings** to `NaN`. Raw `time` incremented by `+1s` instead of `+60s`; diurnal solar autocorrelation (`lag=720: -0.321`, `lag=1440: +0.711`) and seasonal temp curve (28°F → 73°F → 29°F) prove **1-minute cadence**. Live SunShare rules intentionally omit appliance-specific advice because SunShare stores monthly totals.

---

## Actual Executed Evaluation Metrics

Full table: [`outputs/model_metrics.csv`](outputs/model_metrics.csv).

### Model 1 — Anomaly Detection (Chronological 70/30: 3,500 train / 1,500 test, 85 abnormal in test)
| Model | Precision | Recall | F1 | ROC-AUC | PR-AUC | TN / FP / FN / TP |
|-------|-----------|--------|----|---------|--------|-------------------|
| `IsolationForest` (unsupervised, contamination=0.05) | 0.4835 | 0.5176 | 0.5000 | **0.9445** | 0.5454 | 1368 / 47 / 41 / 44 |
| Z-score baseline (`\|z\| ≥ 2.0`, eval only) | 0.5176 | 0.5176 | 0.5176 | 0.8221 | 0.4625 | 1374 / 41 / 41 / 44 |
| Supervised `RandomForestClassifier` (benchmark only) | 0.9403 | 0.7412 | 0.8289 | 0.9978 | 0.9566 | 1411 / 4 / 22 / 63 |

*Score direction:* `higher_means_more_anomalous` (normalized monotonically to `[0, 1]`). Strong ROC-AUC (`0.9445`) shows good anomaly ranking even without labels; fixed `0.05` contamination yields moderate F1 because test anomaly prevalence is slightly higher (`85/1500 = 5.67%`).

### Model 2 — Monthly Consumption Prediction (Chronological Holdout: Test `2010-01`..`2010-10`, 10 months)
| Model | MAE (kWh/mo) | RMSE (kWh/mo) | R² |
|-------|--------------|---------------|----|
| `RandomForestRegressor` (seasonal, 24 train mo) | 58.760 | 63.962 | 0.8647 |
| `RandomForestRegressor` (short-history, 33 train mo) | **43.850** | **53.049** | **0.9069** |
| Baseline: Last-month naive | 125.046 | 136.883 | 0.3803 |
| Baseline: Seasonal-naive (same month prev year) | 57.648 | 64.365 | 0.8630 |

*Key insight:* Both RF models strongly beat last-month naive, and the short-history RF (more training months, 33 vs 24) also beats seasonal-naive! Still, this is **1 single French household** — recalibrate on multi-household approved SunShare data before production.

### Model 3 — Daily Solar Generation Prediction (Chronological by Date: Train `< 2020-06-07` [786 inv-days], Test `≥ 2020-06-07` [426 inv-days])
| Model | MAE (kWh/day/inv) | RMSE (kWh/day/inv) | R² |
|-------|-------------------|--------------------|----|
| `RandomForestRegressor` (with module temp) | 483.366 | 641.219 | 0.8120 |
| `RandomForestRegressor` (no module temp) | 491.565 | 656.825 | 0.8028 |
| Baseline: Physics PR × Cap × Irradiation | **475.472** | **581.661** | **0.8453** |
| Baseline: Mean specific yield × Cap | 1330.396 | 1559.922 | -0.1125 |

*Key insight:* Across only 34 summer days, a simple physics irradiance-proportional baseline (`R²=0.845`) slightly edges out RandomForest (`R²=0.812`) — honest proof that more multi-season local data is essential before relying purely on tree models for solar forecasting!

---

## Quick Start Commands

```bash
# 1. Create virtualenv & install dependencies
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # Windows PowerShell (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt

# 2. (Optional) Retrain all 4 pipelines from raw datasets (see datasets/raw/README.md)
python training/train_all.py

# Or train individually:
python training/train_anomaly.py
python training/train_consumption.py
python training/train_generation.py
python training/generate_recommendations_csv.py
python training/evaluate_all.py

# 3. Run unit & FastAPI integration tests
pytest -v

# 4. Run the FastAPI ML service (internal only)
# Local dev without API key:
#   PowerShell: $env:SUNSHARE_REQUIRE_API_KEY="false"; uvicorn app.main:app --host 127.0.0.1 --port 8000
# Secured mode:
#   set SUNSHARE_REQUIRE_API_KEY=true and SUNSHARE_INTERNAL_API_KEY=<strong-random-key>
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Interactive OpenAPI docs when running: `http://127.0.0.1:8000/docs`.

---

## Integration Documentation (for Google Antigravity)

- [`integration/SUNSHARE_API_CONTRACT.md`](integration/SUNSHARE_API_CONTRACT.md) — Exact endpoints, request/response JSON, units, errors, `curl` examples
- [`integration/MYSQL_FIELD_MAPPING.md`](integration/MYSQL_FIELD_MAPPING.md) — Conceptual MySQL mapping (`TODO_CONFIRM_SCHEMA` markers where exact columns must be verified)
- [`integration/SPRING_BOOT_INTEGRATION.md`](integration/SPRING_BOOT_INTEGRATION.md) — Java record DTOs, `RestClient` service, timeouts, graceful degradation
- [`integration/ANTIGRAVITY_HANDOFF.md`](integration/ANTIGRAVITY_HANDOFF.md) — Step-by-step repo integration & role-based React dashboard guide

---

## CSV Output Files (`outputs/`)

- `outputs/anomaly_results.csv` (5,000 rows — 30-min normalized research data, NOT SunShare kWh)
- `outputs/consumption_predictions.csv` (34 rows — single-household monthly backtest & holdout)
- `outputs/generation_predictions.csv` (1,212 rows — clean inverter-day predictions vs baselines)
- `outputs/recommendations.csv` (20 rows — hybrid rule outputs across HomeC inferred monthly scenarios + 1 explicitly labelled demo surplus row)
- `outputs/dataset_quality_report.csv` (5 rows — quality summary of all uploaded datasets)
- `outputs/model_metrics.csv` (11 rows — all evaluation metrics & baselines)
