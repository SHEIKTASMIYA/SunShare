"""Tests for Model 4 — Hybrid Energy-Saving Recommendation Engine."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_recommendations_combined_anomaly_spike_and_shortfall():
    resp = client.post(
        "/ml/recommendations/generate",
        json={
            "prediction_period": "2026-06",
            "predicted_consumption_kwh": 380.0,
            "predicted_generation_kwh": 450.0,
            "latest_approved_generation_kwh": 260.0,
            "historical_consumption_kwh": [250.0, 260.0, 255.0],
            "historical_generation_kwh": [410.0, 420.0, 430.0],
            "installation_capacity_kw": 3.5,
            "anomaly_detected": True,
            "anomaly_score": 0.87,
            "anomaly_explanation": "Consumption jumped sharply.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    types = [r["type"] for r in data["recommendations"]]
    priorities = [r["priority"] for r in data["recommendations"]]
    assert "ANOMALY" in types
    assert "CONSUMPTION" in types
    assert "GENERATION" in types
    assert priorities[0] == "HIGH"
    # Ensure no duplicate titles
    titles = [r["title"] for r in data["recommendations"]]
    assert len(titles) == len(set(titles))
    # Ensure disclaimer keeps SunShare boundary clear
    assert "does not physically transfer" in data["disclaimer"]


def test_recommendations_surplus_opportunity_wording():
    resp = client.post(
        "/ml/recommendations/generate",
        json={
            "prediction_period": "2026-05",
            "predicted_consumption_kwh": 220.0,
            "predicted_generation_kwh": 420.0,
            "historical_consumption_kwh": [210.0, 225.0, 220.0],
            "installation_capacity_kw": 3.5,
            "anomaly_detected": False,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    surplus_recs = [r for r in data["recommendations"] if r["type"] == "SURPLUS_OPPORTUNITY"]
    assert len(surplus_recs) == 1
    assert "does not physically transfer" in surplus_recs[0]["explanation"]


def test_recommendations_minimal_payload_returns_data_quality_note():
    resp = client.post("/ml/recommendations/generate", json={"installation_capacity_kw": 3.0})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["recommendations"]) >= 1
    assert data["recommendations"][0]["type"] == "DATA_QUALITY"
