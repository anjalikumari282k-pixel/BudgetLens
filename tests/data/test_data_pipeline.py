"""Pytest validation suite for BudgetLens synthetic dataset and financial reconciliations."""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from validate_data import run_validations


def test_all_data_quality_and_reconciliations_pass():
    checks = run_validations()
    failures = [c for c in checks if c["status"] != "PASS"]
    assert not failures, f"Failed checks: {failures}"
