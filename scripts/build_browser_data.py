#!/usr/bin/env python3
"""Build compact JSON extracts for the browser and downloadable sample assets."""

from __future__ import annotations

import json
import shutil
from pathlib import Path
import pandas as pd


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    proc = root / "data" / "processed"
    syn = root / "data" / "synthetic"
    pub_data = root / "public" / "data"
    pub_dl = root / "public" / "downloads"
    pub_data.mkdir(parents=True, exist_ok=True)
    pub_dl.mkdir(parents=True, exist_ok=True)

    # 1. Dimensions bundle
    dims = {}
    for name in [
        "dim_date", "dim_market", "dim_product", "dim_customer",
        "dim_department", "dim_cost_center", "dim_account", "dim_scenario",
    ]:
        df = pd.read_parquet(proc / f"{name}.parquet")
        dims[name] = df.to_dict(orient="records")

    with open(pub_data / "dimensions.json", "w", encoding="utf-8") as f:
        json.dump(dims, f, separators=(",", ":"))

    # 2. Financial statements / P&L / Budget / Forecast fact extract
    fin = pd.read_parquet(proc / "fact_financials.parquet")
    fin_cols = [
        "period", "market_id", "department_id", "cost_center_id",
        "account_id", "scenario_id", "local_currency",
        "amount_local", "exchange_rate", "amount_inr",
    ]
    fin[fin_cols].to_json(pub_data / "financials.json", orient="records")

    # 3. Aggregated Sales by Product x Market x Period x Scenario (for PVM, Product, Category)
    sales = pd.read_parquet(proc / "fact_sales.parquet")
    sales["gross_sales_inr"] = (sales["gross_sales"] * sales["exchange_rate"]).round(2)
    sales["cogs_inr"] = (sales["manufacturing_cost"] * sales["exchange_rate"]).round(2)
    sales["dist_cost_inr"] = (sales["distribution_cost"] * sales["exchange_rate"]).round(2)
    sales["deductions_inr"] = (
        (sales["sales_returns"] + sales["standard_discount"] + sales["promotional_discount"] + sales["rebate_amount"])
        * sales["exchange_rate"]
    ).round(2)

    prod_agg = sales.groupby(["period", "market_id", "product_id", "scenario_id", "local_currency"], as_index=False).agg({
        "quantity": "sum",
        "gross_sales": "sum",
        "sales_returns": "sum",
        "standard_discount": "sum",
        "promotional_discount": "sum",
        "rebate_amount": "sum",
        "net_sales": "sum",
        "manufacturing_cost": "sum",
        "distribution_cost": "sum",
        "gross_sales_inr": "sum",
        "net_sales_inr": "sum",
        "cogs_inr": "sum",
        "dist_cost_inr": "sum",
        "deductions_inr": "sum",
    })
    prod_agg.to_json(pub_data / "sales_by_product.json", orient="records")

    # 4. Aggregated Sales by Customer x Channel x Market x Period x Scenario
    cust_agg = sales.groupby(["period", "market_id", "customer_id", "sales_channel", "scenario_id", "local_currency"], as_index=False).agg({
        "quantity": "sum",
        "gross_sales": "sum",
        "sales_returns": "sum",
        "standard_discount": "sum",
        "promotional_discount": "sum",
        "rebate_amount": "sum",
        "net_sales": "sum",
        "manufacturing_cost": "sum",
        "distribution_cost": "sum",
        "gross_sales_inr": "sum",
        "net_sales_inr": "sum",
        "cogs_inr": "sum",
        "dist_cost_inr": "sum",
        "deductions_inr": "sum",
    })
    cust_agg.to_json(pub_data / "sales_by_customer.json", orient="records")

    # 5. Supporting facts
    for fname in ["fact_headcount", "fact_trade_spend", "fact_fx_rates", "fact_forecast", "fact_capex", "fact_business_events"]:
        df = pd.read_parquet(proc / f"{fname}.parquet")
        out_name = fname.replace("fact_", "") + ".json"
        df.to_json(pub_data / out_name, orient="records")

    # 6. Copy downloadable samples to public/downloads/
    shutil.copy2(syn / "fact_financials.csv", pub_dl / "sample_financials.csv")
    shutil.copy2(syn / "fact_budget.csv", pub_dl / "budget_template.csv")
    shutil.copy2(syn / "fact_fx_rates.csv", pub_dl / "fx_rates.csv")
    sales.head(5000).to_csv(pub_dl / "sample_sales_5000.csv", index=False)

    total_kb = sum(p.stat().st_size for p in pub_data.glob("*.json")) / 1024.0
    print(f"Built browser JSON extracts in public/data/ ({total_kb:,.1f} KB total)")


if __name__ == "__main__":
    main()
