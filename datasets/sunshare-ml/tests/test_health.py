"""Health, status, auth, and missing-artifact safety tests."""

from __future__ import annotations

from pathlib import Path
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _make_settings(**overrides) -> Settings:
    base = Settings(
        env="test",
        host="127.0.0.1",
        port=8000,
        log_level="WARNING",
        require_api_key=False,
        internal_api_key="",
        artifacts_dir=Path(__file__).resolve().parent.parent / "artifacts",
        raw_data_dir=Path(__file__).resolve().parent.parent / "datasets" / "raw",
        processed_data_dir=Path(__file__).resolve().parent.parent / "datasets" / "processed",
        outputs_dir=Path(__file__).resolve().parent.parent / "outputs",
        model_version_tag="1.0.0",
    )
    return Settings(**{**base.__dict__, **overrides})


def test_health_endpoint_ok():
    client = TestClient(create_app(_make_settings()))
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "sunshare-ml"
    assert "anomaly" in body["models_loaded"]
    assert body["models_loaded"]["recommendations"] is True


def test_models_status_requires_api_key_when_enabled():
    client = TestClient(
        create_app(_make_settings(require_api_key=True, internal_api_key="test-secret-123"))
    )
    # Missing key -> 401
    assert client.get("/ml/models/status").status_code == 401
    # Wrong key -> 401
    assert client.get("/ml/models/status", headers={"X-Internal-API-Key": "wrong"}).status_code == 401
    # Valid key -> 200
    resp = client.get("/ml/models/status", headers={"X-Internal-API-Key": "test-secret-123"})
    assert resp.status_code == 200
    assert "models" in resp.json()


def test_missing_artifacts_fail_gracefully(tmp_path: Path):
    client = TestClient(create_app(_make_settings(artifacts_dir=tmp_path)))
    # Health stays 200 without crashing
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["models_loaded"]["anomaly"] is False
    assert health.json()["models_loaded"]["consumption"] is False
    assert health.json()["models_loaded"]["generation"] is False

    # Interval research endpoint returns safe 503 (no stack trace, no local path)
    r = client.post(
        "/ml/anomaly/detect-interval-research",
        json={
            "electricity_consumed": 0.4,
            "temperature": 0.5,
            "humidity": 0.5,
            "wind_speed": 0.4,
            "avg_past_consumption": 0.45,
        },
    )
    assert r.status_code == 503
    assert str(tmp_path) not in r.text

    # Consumption & generation gracefully return fallbacks
    cons = client.post(
        "/ml/consumption/predict",
        json={"target_month": 6, "target_year": 2026, "historical_consumption_kwh": [200, 210, 220]},
    )
    assert cons.status_code == 200
    assert cons.json()["fallback_used"] is True
    assert cons.json()["predicted_consumption_kwh"] == 210.0

    gen = client.post(
        "/ml/generation/predict",
        json={"target_month": 6, "target_year": 2026, "installation_capacity_kw": 3.0},
    )
    assert gen.status_code == 200
    assert gen.json()["fallback_used"] is True
    assert gen.json()["predicted_generation_kwh"] > 0
