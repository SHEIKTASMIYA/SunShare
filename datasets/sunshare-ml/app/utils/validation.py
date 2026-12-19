"""Shared validation and safety helpers for SunShare ML Service."""

from __future__ import annotations

import math
from typing import Iterable


def is_finite_number(value: object) -> bool:
    if value is None or isinstance(value, bool):
        return False
    try:
        return math.isfinite(float(value))
    except (TypeError, ValueError):
        return False


def validate_non_negative(value: float | None, name: str) -> None:
    if value is None:
        return
    if not is_finite_number(value):
        raise ValueError(f"{name} must be a finite number.")
    if float(value) < 0:
        raise ValueError(f"{name} must be non-negative.")


def validate_month_year(month: int, year: int) -> None:
    if not (1 <= month <= 12):
        raise ValueError("reporting_month / target_month must be between 1 and 12.")
    if not (2000 <= year <= 2100):
        raise ValueError("reporting_year / target_year must be between 2000 and 2100.")


def clean_finite_list(values: Iterable[float | None]) -> list[float]:
    """Keep valid finite numbers without replacing missing values with zero."""
    return [float(v) for v in values if v is not None and is_finite_number(v)]


def safe_round(value: float | None, digits: int = 2) -> float | None:
    if value is None or not is_finite_number(value):
        return None
    return round(float(value), digits)
