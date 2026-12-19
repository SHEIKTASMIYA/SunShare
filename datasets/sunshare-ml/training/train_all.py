"""Single command to train all four SunShare ML modules and generate all outputs."""

from __future__ import annotations

import sys
from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parent.parent
if str(PACKAGE_ROOT) not in sys.path:
    sys.path.insert(0, str(PACKAGE_ROOT))

from training.evaluate_all import build_reports
from training.generate_recommendations_csv import generate_recommendations_and_homec_profile
from training.train_anomaly import train_anomaly
from training.train_consumption import train_consumption
from training.train_generation import train_generation


def main() -> None:
    print("=" * 72)
    print("SunShare ML Package — Full Training & Evaluation Run")
    print("=" * 72)
    train_anomaly()
    train_consumption()
    train_generation()
    homec_summary = generate_recommendations_and_homec_profile()
    build_reports(homec_summary=homec_summary)
    print("=" * 72)
    print("All models, artifacts, processed datasets, and output CSVs generated.")
    print("=" * 72)


if __name__ == "__main__":
    main()
