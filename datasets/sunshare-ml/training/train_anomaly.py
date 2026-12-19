"""Train Model 1 — Anomaly Detection (Isolation Forest research model on 30-min intervals).

IMPORTANT:
- `smart_meter_data.csv` is a normalized (0..1, unitless), 30-minute interval dataset.
- Ground-truth `Anomaly_Label` is strictly EXCLUDED from Isolation Forest features.
- A chronological 70/30 split is used to avoid temporal leakage.
- A supervised RandomForestClassifier benchmark is trained separately ONLY for
  evaluation comparison (never deployed as the unsupervised detector).
- Live SunShare monthly readings use statistical/rule-based fallback checks inside
  `app/services/anomaly_service.py` until real approved monthly history exists.
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import RobustScaler

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from app.config import get_settings
from app.preprocessing.anomaly_preprocessing import (
    INTERVAL_MODEL_FEATURES,
    build_interval_features,
    extract_binary_labels,
    load_smart_meter_raw,
)

RANDOM_STATE = 42


def _eval_binary(y_true: np.ndarray, y_pred: np.ndarray, y_score: np.ndarray) -> dict:
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return {
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_score)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_score)), 4),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
        "support_positive": int(y_true.sum()),
        "support_total": int(len(y_true)),
    }


def train_anomaly() -> dict:
    settings = get_settings()
    raw_path = settings.raw_data_dir / "smart_meter_data.csv"
    if not raw_path.exists():
        raise FileNotFoundError(f"Expected {raw_path}")

    df = load_smart_meter_raw(str(raw_path))
    X = build_interval_features(df)
    y = extract_binary_labels(df)

    # Chronological 70/30 split (no shuffling)
    split_idx = int(len(df) * 0.70)
    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_test = y[:split_idx], y[split_idx:]

    # Use training-set anomaly rate as informative contamination reference (still unsupervised fit!)
    train_anomaly_rate = float(np.clip(y_train.mean(), 0.01, 0.25))
    contamination = 0.05  # Matches domain prior of ~5% rare anomalies

    iforest_pipeline = Pipeline(
        [
            ("scaler", RobustScaler()),
            (
                "model",
                IsolationForest(
                    n_estimators=300,
                    contamination=contamination,
                    max_samples="auto",
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    iforest_pipeline.fit(X_train)

    # decision_function: higher = more normal. Invert so higher = more anomalous.
    train_raw_score = -iforest_pipeline.decision_function(X_train)
    all_raw_score = -iforest_pipeline.decision_function(X)
    test_raw_score = all_raw_score[split_idx:]

    # Normalize score monotonically to [0, 1] using train quantiles (p01..p99.5) for interpretability
    score_lo = float(np.percentile(train_raw_score, 1))
    score_hi = float(np.percentile(train_raw_score, 99.5))
    if score_hi <= score_lo:
        score_hi = score_lo + 1.0

    def _norm_score(raw: np.ndarray) -> np.ndarray:
        return np.clip((raw - score_lo) / (score_hi - score_lo), 0.0, 1.0)

    all_norm_score = _norm_score(all_raw_score)
    test_norm_score = all_norm_score[split_idx:]

    # IsolationForest.predict returns -1 for anomaly, +1 for normal
    all_pred_if = (iforest_pipeline.predict(X) == -1).astype(int)
    test_pred_if = all_pred_if[split_idx:]
    iforest_metrics = _eval_binary(y_test, test_pred_if, test_norm_score)

    # Supervised comparison baseline (NOT saved as the unsupervised anomaly detector)
    rf_baseline = Pipeline(
        [
            ("scaler", RobustScaler()),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=200,
                    class_weight="balanced",
                    random_state=RANDOM_STATE,
                ),
            ),
        ]
    )
    rf_baseline.fit(X_train, y_train)
    rf_prob = rf_baseline.predict_proba(X_test)[:, 1]
    rf_pred = (rf_prob >= 0.5).astype(int)
    rf_metrics = _eval_binary(y_test, rf_pred, rf_prob)

    # Also test a simple unsupervised z-score baseline on Electricity_Consumed
    mu = float(X_train["Electricity_Consumed"].mean())
    sigma = float(X_train["Electricity_Consumed"].std(ddof=1))
    z_test = np.abs((X_test["Electricity_Consumed"].to_numpy() - mu) / max(sigma, 1e-6))
    z_pred = (z_test >= 2.0).astype(int)
    z_metrics = _eval_binary(y_test, z_pred, z_test)

    # Persist processed features & predictions
    settings.processed_data_dir.mkdir(parents=True, exist_ok=True)
    proc_df = X.copy()
    proc_df.insert(0, "source_row_number", np.arange(1, len(df) + 1))
    proc_df.insert(1, "Timestamp", df["Timestamp"].astype(str))
    proc_df["ground_truth_label_eval_only"] = df["Anomaly_Label"]
    proc_df.to_csv(settings.processed_data_dir / "smart_meter_features.csv", index=False)

    settings.outputs_dir.mkdir(parents=True, exist_ok=True)
    out_df = pd.DataFrame(
        {
            "source_row_number": np.arange(1, len(df) + 1),
            "timestamp": df["Timestamp"].astype(str),
            "split": ["train"] * split_idx + ["test"] * (len(df) - split_idx),
            "electricity_consumed_normalized": df["Electricity_Consumed"].round(6),
            "avg_past_consumption_normalized": df["Avg_Past_Consumption"].round(6),
            "temperature_normalized": df["Temperature"].round(6),
            "humidity_normalized": df["Humidity"].round(6),
            "wind_speed_normalized": df["Wind_Speed"].round(6),
            "anomaly_score": np.round(all_norm_score, 4),
            "raw_neg_decision_score": np.round(all_raw_score, 5),
            "predicted_anomaly": all_pred_if.astype(bool),
            "ground_truth_label": df["Anomaly_Label"],
            "score_direction": "higher_means_more_anomalous",
            "dataset_note": "normalized_30min_research_data_not_sunshare_kwh",
        }
    )
    out_df.to_csv(settings.outputs_dir / "anomaly_results.csv", index=False)

    # Save artifact bundle & metadata
    artifact_dir = settings.artifacts_dir / "anomaly"
    artifact_dir.mkdir(parents=True, exist_ok=True)
    model_version = settings.model_version_tag
    trained_at = datetime.now(timezone.utc).isoformat()

    bundle = {
        "pipeline": iforest_pipeline,
        "features": INTERVAL_MODEL_FEATURES,
        "score_lo": score_lo,
        "score_hi": score_hi,
        "score_direction": "higher_means_more_anomalous",
        "contamination": contamination,
        "model_version": model_version,
        "input_scope": "normalized_30min_interval_only",
        "training_date": trained_at,
        "train_stats_electricity": {"mean": mu, "std": sigma},
    }
    joblib.dump(bundle, artifact_dir / "anomaly_model.joblib")

    metadata = {
        "model_name": "SunShare Anomaly Detection (Interval Research Model + Monthly Fallback)",
        "model_version": model_version,
        "model_type": "IsolationForest (RobustScaler Pipeline)",
        "training_dataset": "smart_meter_data.csv",
        "training_date": trained_at,
        "live_inference_mode": "monthly_statistical_fallback (interval IsolationForest exposed separately for research mode only)",
        "production_ready": False,
        "ordered_features": INTERVAL_MODEL_FEATURES,
        "target_excluded_from_features": True,
        "units": "unitless normalized [0, 1] — undocumented physical units in source dataset",
        "expected_input_range": {f: [0.0, 1.0] for f in INTERVAL_MODEL_FEATURES[:5]},
        "score_direction": "higher_means_more_anomalous",
        "contamination_used": contamination,
        "train_ground_truth_anomaly_rate": round(train_anomaly_rate, 4),
        "split_strategy": f"chronological 70/30 ({split_idx} train / {len(df) - split_idx} test)",
        "metrics_test": {
            "isolation_forest": iforest_metrics,
            "zscore_baseline_eval_only": z_metrics,
            "supervised_rf_benchmark_eval_only": rf_metrics,
        },
        "limitations": [
            "Source dataset has 30-minute normalized [0,1] values with undocumented physical units.",
            "Cannot validly ingest raw SunShare monthly kWh totals directly into the fitted IsolationForest.",
            "Live monthly endpoint uses transparent statistical/rule checks and always sets requires_review=true when flagged.",
            "Real approved SunShare monthly readings are required before training a production monthly anomaly model.",
        ],
    }
    (artifact_dir / "model_metadata.json").write_text(
        json.dumps(metadata, indent=2), encoding="utf-8"
    )

    print(f"[Anomaly] Done. IForest test F1={iforest_metrics['f1']}, PR-AUC={iforest_metrics['pr_auc']}, ROC-AUC={iforest_metrics['roc_auc']}")
    print(f"[Anomaly] Z-score baseline test F1={z_metrics['f1']} | Supervised RF benchmark F1={rf_metrics['f1']}")
    return metadata


if __name__ == "__main__":
    train_anomaly()
