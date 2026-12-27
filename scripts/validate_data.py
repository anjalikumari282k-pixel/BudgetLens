#!/usr/bin/env python3
"""Data quality and financial reconciliation validator for BudgetLens."""

from __future__ import annotations

import json
import sys
from pathlib import Path
import duckdb
import pandas as pd


def run_validations() -> list[dict]:
    root = Path(__file__).resolve().parent.parent
    proc = root / "data" / "processed"
    results = []

    def check(name: str, passed: bool, detail: str) -> None:
        results.append({"check": name, "status": "PASS" if passed else "FAIL", "detail": detail})

    # Load core tables
    sales = pd.read_parquet(proc / "fact_sales.parquet")
    fin = pd.read_parquet(proc / "fact_financials.parquet")
    bud = pd.read_parquet(proc / "fact_budget.parquet")
    hc = pd.read_parquet(proc / "fact_headcount.parquet")
    fx = pd.read_parquet(proc / "fact_fx_rates.parquet")
    dim_mkt = pd.read_parquet(proc / "dim_market.parquet")
    dim_prod = pd.read_parquet(proc / "dim_product.parquet")
    dim_cust = pd.read_parquet(proc / "dim_customer.parquet")
    dim_acc = pd.read_parquet(proc / "dim_account.parquet")

    # 1. Primary key uniqueness
    check("Unique fact_sales.transaction_id", sales["transaction_id"].is_unique, f"{len(sales):,} rows")
    check("Unique fact_financials.record_id", fin["record_id"].is_unique, f"{len(fin):,} rows")
    check("Unique fact_budget.budget_id", bud["budget_id"].is_unique, f"{len(bud):,} rows")

    # 2. Foreign key integrity
    orphan_mkt = set(sales["market_id"]) - set(dim_mkt["market_id"])
    orphan_prod = set(sales["product_id"]) - set(dim_prod["product_id"])
    orphan_cust = set(sales["customer_id"]) - set(dim_cust["customer_id"])
    check("Valid market_id FK in fact_sales", len(orphan_mkt) == 0, f"Orphans: {len(orphan_mkt)}")
    check("Valid product_id FK in fact_sales", len(orphan_prod) == 0, f"Orphans: {len(orphan_prod)}")
    check("Valid customer_id FK in fact_sales", len(orphan_cust) == 0, f"Orphans: {len(orphan_cust)}")

    # 3. Positive FX rates & cut-off compliance
    bad_fx = fx[(fx["actual_average_rate"] <= 0) | (fx["budget_rate"] <= 0) | (fx["forecast_rate"] <= 0)]
    check("Positive FX rates", len(bad_fx) == 0, f"Invalid FX rows: {len(bad_fx)}")

    future_act = fin[(fin["scenario_id"] == "ACT") & (fin["period"] > "2026-09")]
    check("No actuals past 2026-09 cut-off", len(future_act) == 0, f"Future ACT rows: {len(future_act)}")

    # 4. Gross-to-Net reconciliation in fact_sales
    calc_net = (
        sales["gross_sales"] - sales["sales_returns"] - sales["standard_discount"]
        - sales["promotional_discount"] - sales["rebate_amount"]
    )
    max_net_diff = float((calc_net - sales["net_sales"]).abs().max())
    check("fact_sales Gross-to-Net reconciliation", max_net_diff < 0.05, f"Max diff: {max_net_diff:.6f}")

    # 5. fact_sales Net Sales reconciles to fact_financials Net Revenue (2026 YTD ACT)
    s_ytd = sales[(sales["scenario_id"] == "ACT") & (sales["period"].between("2026-01", "2026-09"))]["net_sales_inr"].sum()
    f_rev = fin.merge(dim_acc[["account_id", "account_type", "reporting_sign"]], on="account_id")
    f_ytd = f_rev[
        (f_rev["scenario_id"] == "ACT")
        & (f_rev["period"].between("2026-01", "2026-09"))
        & (f_rev["account_type"].isin(["Revenue", "Contra-Revenue"]))
    ]
    f_ytd_net = (f_ytd["amount_inr"] * f_ytd["reporting_sign"]).sum()
    rev_diff = abs(float(s_ytd - f_ytd_net))
    check("fact_sales vs fact_financials Net Revenue (2026 YTD)", rev_diff < 5000.0, f"Diff INR: {rev_diff:,.2f}")

    # 6. fact_headcount (excl. Mfg) reconciles to ACC-6400 Employee Expenses
    hc_non_mfg = hc[(hc["department_id"] != "DEPT-MFG") & (hc["scenario_id"] == "ACT")]["payroll_cost_inr"].sum()
    fin_emp = fin[(fin["account_id"] == "ACC-6400") & (fin["scenario_id"] == "ACT")]["amount_inr"].sum()
    emp_diff = abs(float(hc_non_mfg - fin_emp))
    check("fact_headcount vs ACC-6400 Employee Expenses", emp_diff < 100.0, f"Diff INR: {emp_diff:,.2f}")

    # 7. fact_budget reconciles to fact_financials BUD
    bud_tot = bud["approved_amount_inr"].sum()
    fin_bud_tot = fin[fin["scenario_id"] == "BUD"]["amount_inr"].sum()
    bud_diff = abs(float(bud_tot - fin_bud_tot))
    check("fact_budget vs fact_financials BUD", bud_diff < 10.0, f"Diff INR: {bud_diff:,.2f}")

    return results


if __name__ == "__main__":
    checks = run_validations()
    failed = [c for c in checks if c["status"] != "PASS"]
    for c in checks:
        print(f"[{c['status']}] {c['check']} — {c['detail']}")
    out_dir = Path(__file__).resolve().parent.parent / "public" / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    with open(out_dir / "data_quality.json", "w", encoding="utf-8") as f:
        json.dump(checks, f, indent=2)
    if failed:
        sys.exit(1)
