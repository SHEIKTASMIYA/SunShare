"""Tests for Model 2 — Monthly Consumption Prediction."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_consumption_predict_full_seasonal_history():
    history = [
        820, 790, 710, 620, 560, 510,
        490, 505, 580, 690, 760, 840,
    ]
    resp = client.post(
        "/ml/consumption/predict",
        json={
            "target_month": 1,
            "target_year": 2027,
            "historical_consumption_kwh": history,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["prediction_period"] == "2027-01"
    assert data["predicted_consumption_kwh"] is not None
    assert data["predicted_consumption_kwh"] > 0
    assert data["input_history_months"] == 12
    assert data["model_mode"] == "rf_seasonal_monthly_prototype"
    assert data["fallback_used"] is False


def test_consumption_predict_short_history_3_months():
    resp = client.post(
        "/ml/consumption/predict",
        json={
            "target_month": 7,
            "target_year": 2026,
            "historical_consumption_kwh": [260, 275, 290],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_mode"] == "rf_short_history_monthly_prototype"
    assert data["predicted_consumption_kwh"] > 0
    assert data["fallback_used"] is True


def test_consumption_predict_insufficient_history_1_month_fallback():
    resp = client.post(
        "/ml/consumption/predict",
        json={
            "target_month": 7,
            "target_year": 2026,
            "historical_consumption_kwh": [240.0],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_mode"] == "history_mean_fallback"
    assert data["predicted_consumption_kwh"] == 240.0
    assert data["fallback_used"] is True


def test_consumption_predict_empty_history_returns_null():
    resp = client.post(
        "/ml/consumption/predict",
        json={
            "target_month": 7,
            "target_year": 2026,
            "historical_consumption_kwh": [],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["predicted_consumption_kwh"] is None
    assert data["model_mode"] == "insufficient_history"
    assert data["fallback_used"] is True


def test_consumption_rejects_negative_values():
    resp = client.post(
        "/ml/consumption/predict",
        json={
            "target_month": 7,
            "target_year": 2026,
            "historical_consumption_kwh": [200.0, -10.0, 210.0],
        },
    )
    assert resp.status_code == 422
