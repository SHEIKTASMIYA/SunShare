"""Tests for Model 3 — Weather-Based Solar Generation Prediction."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_generation_predict_residential_rooftop_scales_physically():
    """A 5 kW rooftop must NOT clamp to utility-scale (~1,200 kW) tree outputs."""
    resp = client.post(
        "/ml/generation/predict",
        json={
            "target_month": 5,
            "target_year": 2026,
            "installation_capacity_kw": 5.0,
            "daily_irradiation_kwh_m2": 5.5,
            "ambient_temp_mean_c": 29.0,
            "ambient_temp_max_c": 35.0,
            "daylight_hours": 12.5,
            "weather_source": "climatology_test",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["prediction_period"] == "2026-05"
    assert data["model_mode"] == "rf_specific_yield_scaled_prototype"
    assert data["fallback_used"] is True
    # Physically plausible 5 kW rooftop monthly output (~450–900 kWh/month)
    assert 350.0 <= data["predicted_generation_kwh"] <= 1050.0
    assert data["weather_source"] == "climatology_test"


def test_generation_predict_utility_scale_with_module_temp():
    resp = client.post(
        "/ml/generation/predict",
        json={
            "target_month": 6,
            "target_year": 2026,
            "installation_capacity_kw": 1250.0,
            "daily_irradiation_kwh_m2": 5.4,
            "ambient_temp_mean_c": 27.5,
            "ambient_temp_max_c": 33.0,
            "module_temp_mean_c": 36.0,
            "daylight_hours": 12.5,
            "weather_source": "sensor_test",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_mode"] == "rf_daily_scaled_monthly_prototype"
    assert data["fallback_used"] is False
    assert data["predicted_daily_kwh"] > 1000.0


def test_generation_predict_without_weather_uses_fallback():
    resp = client.post(
        "/ml/generation/predict",
        json={
            "target_month": 4,
            "target_year": 2026,
            "installation_capacity_kw": 3.0,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_mode"] == "capacity_factor_fallback"
    assert data["fallback_used"] is True
    assert 200.0 <= data["predicted_generation_kwh"] <= 700.0
