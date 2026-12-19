"""Centralized runtime configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parent.parent


def _resolve_path(env_value: str | None, default: Path) -> Path:
    if not env_value:
        return default
    p = Path(env_value)
    return p if p.is_absolute() else (PACKAGE_ROOT / p).resolve()


def _parse_bool(value: str | None, default: bool) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    env: str
    host: str
    port: int
    log_level: str
    require_api_key: bool
    internal_api_key: str
    artifacts_dir: Path
    raw_data_dir: Path
    processed_data_dir: Path
    outputs_dir: Path
    model_version_tag: str

    @property
    def anomaly_model_path(self) -> Path:
        return self.artifacts_dir / "anomaly" / "anomaly_model.joblib"

    @property
    def anomaly_metadata_path(self) -> Path:
        return self.artifacts_dir / "anomaly" / "model_metadata.json"

    @property
    def consumption_model_path(self) -> Path:
        return self.artifacts_dir / "consumption" / "consumption_model.joblib"

    @property
    def consumption_metadata_path(self) -> Path:
        return self.artifacts_dir / "consumption" / "model_metadata.json"

    @property
    def generation_model_path(self) -> Path:
        return self.artifacts_dir / "generation" / "generation_model.joblib"

    @property
    def generation_metadata_path(self) -> Path:
        return self.artifacts_dir / "generation" / "model_metadata.json"

    @property
    def recommendation_rules_path(self) -> Path:
        return self.artifacts_dir / "recommendations" / "recommendation_rules.json"


def _default_raw_dir() -> Path:
    local_raw = PACKAGE_ROOT / "datasets" / "raw"
    # If raw files are stored directly in datasets/raw/, prefer that; else check parent folder.
    if (local_raw / "smart_meter_data.csv").exists():
        return local_raw
    parent_dir = PACKAGE_ROOT.parent
    if (parent_dir / "smart_meter_data.csv").exists():
        return parent_dir
    return local_raw


def get_settings() -> Settings:
    return Settings(
        env=os.getenv("SUNSHARE_ENV", "development"),
        host=os.getenv("SUNSHARE_HOST", "127.0.0.1"),
        port=int(os.getenv("SUNSHARE_PORT", "8000")),
        log_level=os.getenv("SUNSHARE_LOG_LEVEL", "INFO").upper(),
        require_api_key=_parse_bool(os.getenv("SUNSHARE_REQUIRE_API_KEY"), default=False),
        internal_api_key=os.getenv("SUNSHARE_INTERNAL_API_KEY", ""),
        artifacts_dir=_resolve_path(os.getenv("SUNSHARE_ARTIFACTS_DIR"), PACKAGE_ROOT / "artifacts"),
        raw_data_dir=_resolve_path(os.getenv("SUNSHARE_RAW_DATA_DIR"), _default_raw_dir()),
        processed_data_dir=_resolve_path(
            os.getenv("SUNSHARE_PROCESSED_DATA_DIR"), PACKAGE_ROOT / "datasets" / "processed"
        ),
        outputs_dir=_resolve_path(os.getenv("SUNSHARE_OUTPUTS_DIR"), PACKAGE_ROOT / "outputs"),
        model_version_tag=os.getenv("SUNSHARE_MODEL_VERSION_TAG", "1.0.0"),
    )
