"""Tests for Model 1 — Anomaly Detection (monthly fallback + interval research)."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_monthly_anomaly_normal_reading():
    resp = client.post(
        "/ml/anomaly/detect",
        json={
            "reporting_month": 5,
            "reporting_year": 2026,
            "consumption_kwh": 265.0,
            "generation_kwh": 420.0,
            "installation_capacity_kw": 3.5,
            "historical_consumption_kwh": [250.0, 260.0, 255.0, 270.0],
            "historical_generation_kwh": [400.0, 415.0, 410.0, 430.0],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["anomaly"] is False
    assert data["requires_review"] is False
    assert data["score_direction"] == "higher_means_more_anomalous"
    assert data["model_mode"] == "monthly_statistical_fallback"


def test_monthly_anomaly_flags_spike_for_review():
    resp = client.post(
        "/ml/anomaly/detect",
        json={
            "reporting_month": 5,
            "reporting_year": 2026,
            "consumption_kwh": 950.0,
            "historical_consumption_kwh": [250.0, 260.0, 255.0, 258.0, 262.0],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["anomaly"] is True
    assert data["requires_review"] is True
    assert "CONSUMPTION_HIGH_OUTLIER" in data["flags"]
    assert 0.5 <= data["anomaly_score"] <= 1.0


def test_monthly_anomaly_flags_physical_impossible_generation():
    resp = client.post(
        "/ml/anomaly/detect",
        json={
            "reporting_month": 5,
            "reporting_year": 2026,
            "generation_kwh": 5000.0,
            "installation_capacity_kw": 3.0,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["anomaly"] is True
    assert "GENERATION_ABOVE_PHYSICAL_BOUND" in data["flags"]


def test_monthly_anomaly_requires_at_least_one_metric():
    resp = client.post(
        "/ml/anomaly/detect",
        json={"reporting_month": 5, "reporting_year": 2026},
    )
    assert resp.status_code == 422


def test_interval_research_endpoint_with_saved_artifact():
    resp = client.post(
        "/ml/anomaly/detect-interval-research",
        json={
            "electricity_consumed": 0.99,
            "temperature": 0.52,
            "humidity": 0.50,
            "wind_speed": 0.46,
            "avg_past_consumption": 0.12,
            "hour_of_day": 14.0,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_mode"] == "interval_isolation_forest_research"
    assert 0.0 <= data["anomaly_score"] <= 1.0
