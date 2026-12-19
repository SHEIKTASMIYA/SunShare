"""Safe artifact loader with metadata inspection and graceful missing-artifact handling."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib

from app.config import Settings

logger = logging.getLogger(__name__)


@dataclass
class LoadedArtifact:
    name: str
    loaded: bool
    model_path: Path
    bundle: dict[str, Any] | None = None
    metadata: dict[str, Any] | None = None
    error: str | None = None

    def status_dict(self) -> dict[str, Any]:
        meta = self.metadata or {}
        return {
            "name": self.name,
            "loaded": self.loaded,
            "model_version": meta.get("model_version"),
            "training_dataset": meta.get("training_dataset"),
            "training_date": meta.get("training_date"),
            "model_type": meta.get("model_type"),
            "live_inference_mode": meta.get("live_inference_mode"),
            "production_ready": bool(meta.get("production_ready", False)),
            "error": self.error,
        }


class ModelRegistry:
    """Holds all loaded ML artifacts and recommendation rules in memory."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.anomaly: LoadedArtifact = self._load_joblib(
            "anomaly", settings.anomaly_model_path, settings.anomaly_metadata_path
        )
        self.consumption: LoadedArtifact = self._load_joblib(
            "consumption", settings.consumption_model_path, settings.consumption_metadata_path
        )
        self.generation: LoadedArtifact = self._load_joblib(
            "generation", settings.generation_model_path, settings.generation_metadata_path
        )
        self.recommendation_rules: dict[str, Any] = self._load_json(
            settings.recommendation_rules_path
        )
        self.recommendation_rules_loaded: bool = bool(self.recommendation_rules)

    def _load_joblib(
        self, name: str, model_path: Path, metadata_path: Path
    ) -> LoadedArtifact:
        metadata: dict[str, Any] | None = None
        if metadata_path.exists():
            try:
                metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
            except Exception as exc:
                logger.warning("Failed to read metadata for %s: %s", name, exc)

        if not model_path.exists():
            logger.warning("Model artifact missing for %s (not yet trained).", name)
            return LoadedArtifact(
                name=name,
                loaded=False,
                model_path=model_path,
                metadata=metadata,
                error="artifact_not_found",
            )
        try:
            bundle = joblib.load(model_path)
            if not isinstance(bundle, dict):
                bundle = {"pipeline": bundle}
            logger.info("Loaded model artifact: %s", name)
            return LoadedArtifact(
                name=name,
                loaded=True,
                model_path=model_path,
                bundle=bundle,
                metadata=metadata,
            )
        except Exception as exc:
            logger.exception("Failed to load model artifact %s", name)
            return LoadedArtifact(
                name=name,
                loaded=False,
                model_path=model_path,
                metadata=metadata,
                error=f"load_error: {type(exc).__name__}",
            )

    def _load_json(self, path: Path) -> dict[str, Any]:
        if not path.exists():
            logger.warning("Recommendation rules file missing.")
            return {}
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            logger.warning("Failed to parse recommendation rules: %s", exc)
            return {}

    def summary(self) -> dict[str, Any]:
        return {
            "models": {
                "anomaly": self.anomaly.status_dict(),
                "consumption": self.consumption.status_dict(),
                "generation": self.generation.status_dict(),
                "recommendations": {
                    "name": "recommendations",
                    "loaded": self.recommendation_rules_loaded,
                    "model_version": self.recommendation_rules.get("rules_version"),
                    "model_type": "hybrid_rule_engine",
                    "live_inference_mode": "rule_based_with_ml_outputs",
                    "production_ready": True,
                    "error": None if self.recommendation_rules_loaded else "rules_not_found",
                },
            }
        }
