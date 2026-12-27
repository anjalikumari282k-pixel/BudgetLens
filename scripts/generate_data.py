#!/usr/bin/env python3
"""Deterministic synthetic FP&A dataset generator for Aurevia Consumer Products (ACP).

Usage:
    python scripts/generate_data.py --seed 42
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import config


def build_dim_date() -> pd.DataFrame:
    dates = pd.date_range("2023-01-01", "2027-12-01", freq="MS")
    rows = []
    for d in dates:
        month_end = d + pd.offsets.MonthEnd(0)
        period = d.strftime("%Y-%m")
        is_closed = period <= config.CUTOFF_PERIOD
        rows.append({
            "date_id": int(d.strftime("%Y%m%d")),
            "calendar_date": d.strftime("%Y-%m-%d"),
            "day": 1,
            "month": d.month,
            "month_name": d.strftime("%b"),
            "quarter": f"Q{(d.month - 1) // 3 + 1}",
            "fiscal_year": d.year,
            "fiscal_period": period,
            "fiscal_quarter": f"{d.year}-Q{(d.month - 1) // 3 + 1}",
            "week": int(d.isocalendar().week),
            "is_month_end": False,
            "month_end_date": month_end.strftime("%Y-%m-%d"),
            "is_closed_period": is_closed,
            "is_actual_period": is_closed,
        })
    return pd.DataFrame(rows)


def build_dim_market() -> pd.DataFrame:
    return pd.DataFrame([
        {
            "market_id": m["market_id"],
            "market_name": m["market_name"],
            "region": m["region"],
            "country": m["country"],
            "local_currency": m["local_currency"],
            "reporting_currency": m["reporting_currency"],
        }
        for m in config.MARKETS
    ])


def build_dim_product() -> pd.DataFrame:
    return pd.DataFrame([
        {
            "product_id": p[0],
            "product_name": p[1],
            "brand": p[2],
            "category": p[3],
            "pack_size": p[4],
            "standard_price": p[5],
            "standard_cost": p[6],
            "launch_date": p[7],
            "product_status": p[8],
        }
        for p in config.PRODUCTS
    ])


def build_dim_customer(rng: np.random.Generator) -> pd.DataFrame:
    # 32 fictional customers distributed across 5 markets and 5 channels
    templates = [
        ("CUST-001", "BharatMart Hypermarkets", "MKT-IN", "Modern trade", "Tier 1 Key Account", 45, 85000000),
        ("CUST-002", "Reliance FreshMart Retail", "MKT-IN", "Modern trade", "Tier 1 Key Account", 45, 78000000),
        ("CUST-003", "Deccan Superstores Pvt Ltd", "MKT-IN", "Modern trade", "Tier 2 Regional", 30, 42000000),
        ("CUST-004", "Kaveri Kirana Distributors", "MKT-IN", "General trade", "Tier 1 Distributor", 30, 55000000),
        ("CUST-005", "Vindhya General Agencies", "MKT-IN", "General trade", "Tier 2 Distributor", 30, 38000000),
        ("CUST-006", "Ganga Wholesale Mart", "MKT-IN", "Wholesale", "Tier 1 Wholesale", 60, 62000000),
        ("CUST-007", "QuickCart India Online", "MKT-IN", "E-commerce", "Digital Native", 15, 48000000),
        ("CUST-008", "BazaarNow Commerce", "MKT-IN", "E-commerce", "Digital Native", 15, 36000000),
        ("CUST-009", "MetroServe Institutional", "MKT-IN", "Institutional sales", "B2B Institutional", 60, 29000000),
        ("CUST-010", "Narmada Trading Co.", "MKT-IN", "Wholesale", "Tier 2 Wholesale", 45, 31000000),
        ("CUST-011", "Surya Retail Chains", "MKT-IN", "General trade", "Tier 2 Distributor", 30, 27000000),
        ("CUST-012", "Indus Hospitality Supply", "MKT-IN", "Institutional sales", "B2B Institutional", 45, 22000000),

        ("CUST-013", "Al-Jazeera Hypermarkets KSA", "MKT-SA", "Modern trade", "Tier 1 Key Account", 45, 3200000),
        ("CUST-014", "Riyadh Oasis Trading", "MKT-SA", "General trade", "Tier 1 Distributor", 30, 2400000),
        ("CUST-015", "Najd Digital Souq", "MKT-SA", "E-commerce", "Digital Native", 15, 1900000),
        ("CUST-016", "Hejaz Wholesale Group", "MKT-SA", "Wholesale", "Tier 1 Wholesale", 60, 2100000),
        ("CUST-017", "Jeddah Modern Grocers", "MKT-SA", "Modern trade", "Tier 2 Regional", 30, 1600000),

        ("CUST-018", "Emirates Grand Mart", "MKT-AE", "Modern trade", "Tier 1 Key Account", 45, 2900000),
        ("CUST-019", "Gulf Pearl Distributors", "MKT-AE", "General trade", "Tier 1 Distributor", 30, 2100000),
        ("CUST-020", "DesertClick E-Retail", "MKT-AE", "E-commerce", "Digital Native", 15, 1700000),
        ("CUST-021", "Dubai Creek Wholesale", "MKT-AE", "Wholesale", "Tier 2 Wholesale", 45, 1500000),
        ("CUST-022", "Crescent Catering Supply", "MKT-AE", "Institutional sales", "B2B Institutional", 60, 1200000),

        ("CUST-023", "Albion Fine Grocers Ltd", "MKT-UK", "Modern trade", "Tier 1 Key Account", 45, 950000),
        ("CUST-024", "Thames Valley Wholesale", "MKT-UK", "Wholesale", "Tier 1 Wholesale", 45, 780000),
        ("CUST-025", "BritBasket Online", "MKT-UK", "E-commerce", "Digital Native", 15, 650000),
        ("CUST-026", "Midlands Ethnic Foods", "MKT-UK", "General trade", "Tier 2 Distributor", 30, 520000),
        ("CUST-027", "Crown Hospitality UK", "MKT-UK", "Institutional sales", "B2B Institutional", 60, 410000),

        ("CUST-028", "LionCity Supermarkets", "MKT-SG", "Modern trade", "Tier 1 Key Account", 30, 1100000),
        ("CUST-029", "Merlion Trade Pte Ltd", "MKT-SG", "General trade", "Tier 1 Distributor", 30, 820000),
        ("CUST-030", "StraitsCart Online", "MKT-SG", "E-commerce", "Digital Native", 15, 740000),
        ("CUST-031", "Marina Wholesale Hub", "MKT-SG", "Wholesale", "Tier 2 Wholesale", 45, 680000),
        ("CUST-032", "Sentosa Institutional Foods", "MKT-SG", "Institutional sales", "B2B Institutional", 45, 490000),
    ]
    return pd.DataFrame([
        {
            "customer_id": c[0],
            "customer_name": c[1],
            "market_id": c[2],
            "channel": c[3],
            "customer_segment": c[4],
            "payment_terms": f"Net {c[5]}",
            "credit_limit": float(c[6]),
        }
        for c in templates
    ])


def build_dim_department() -> pd.DataFrame:
    return pd.DataFrame([
        {
            "department_id": d[0],
            "department_name": d[1],
            "function": d[2],
            "department_owner": d[3],
        }
        for d in config.DEPARTMENTS
    ])


def build_dim_cost_center() -> pd.DataFrame:
    rows = []
    managers = [
        "Ananya Sharma", "Karan Mehta", "Siddharth Nair", "Divya Krishnan",
        "Nikhil Bansal", "Pooja Hegde", "Raghavendra Rao", "Sneha Kulkarni",
        "Varun Tiwari", "Meenakshi Iyer", "Amitabh Sen", "Deepak Verma",
        "Shreya Joshi", "Prashant Gupta", "Swati Deshpande", "Gaurav Mishra",
        "Nandini Menon", "Harishankar Pillai", "Ritika Kapoor", "Manish Saxena",
        "Kavya Reddy", "Saurabh Jain", "Tanvi Kulkarni", "Vivek Choudhary",
    ]
    idx = 0
    for dept_id, dept_name, _, _ in config.DEPARTMENTS:
        for suffix, mkt in [("HQ & Domestic", "MKT-IN"), ("International Ops", "MKT-AE")]:
            cc_id = f"CC-{dept_id.split('-')[1]}-{1 if mkt == 'MKT-IN' else 2}"
            rows.append({
                "cost_center_id": cc_id,
                "cost_center_name": f"{dept_name} — {suffix}",
                "department_id": dept_id,
                "market_id": mkt,
                "responsible_manager": managers[idx % len(managers)],
            })
            idx += 1
    return pd.DataFrame(rows)


def build_dim_account() -> pd.DataFrame:
    return pd.DataFrame([
        {
            "account_id": a[0],
            "account_code": a[1],
            "account_name": a[2],
            "account_type": a[3],
            "account_group": a[4],
            "pnl_category": a[5],
            "normal_balance": a[6],
            "reporting_sign": a[7],
            "favourable_direction": a[8],
            "fixed_or_variable": a[9],
            "controllable_flag": a[10],
        }
        for a in config.ACCOUNTS
    ])


def build_dim_scenario() -> pd.DataFrame:
    return pd.DataFrame([
        {
            "scenario_id": s[0],
            "scenario_name": s[1],
            "scenario_type": s[2],
            "version": s[3],
            "creation_date": s[4],
            "as_of_date": s[5],
            "status": s[6],
        }
        for s in config.SCENARIOS
    ])


def build_fact_fx_rates(dim_date: pd.DataFrame, rng: np.random.Generator) -> pd.DataFrame:
    rows = []
    for _, drow in dim_date.iterrows():
        yr = int(drow["fiscal_year"])
        mo = int(drow["month"])
        period = drow["fiscal_period"]
        for ccy, yr_map in config.FX_BASE_RATES.items():
            base = yr_map[yr]
            if ccy == "INR":
                act_rate = 1.0
                bud_rate = 1.0
                fcst_rate = 1.0
            else:
                # Smooth realistic monthly wave + tiny noise
                wave = np.sin((mo - 1) * np.pi / 6.0) * 0.008 + (mo - 6) * 0.0012
                noise = rng.normal(0, 0.003)
                act_rate = round(base * (1.0 + wave + noise), 4)
                bud_rate = round(config.FX_BUDGET_RATES[ccy] if yr >= 2026 else base * 0.992, 4)
                fcst_rate = round(base * (1.0 + wave * 0.7), 4)
            rows.append({
                "period": period,
                "source_currency": ccy,
                "target_currency": "INR",
                "actual_average_rate": act_rate,
                "budget_rate": bud_rate,
                "forecast_rate": fcst_rate,
                "source_reference": "Calibrated FX Curve (2023-2025 Historical Avg + 2026-2027 Projection)",
            })
    return pd.DataFrame(rows)


def seasonal_factor(month: int, market_id: str, category: str) -> float:
    # Base festive Q4 (Oct-Dec) + Ramadan/Eid (Mar-Apr) in Middle East + Summer beverages (Apr-Jul)
    f = 1.0
    if month in (10, 11, 12):
        f *= 1.16 if market_id == "MKT-IN" else 1.10
    if month in (3, 4) and market_id in ("MKT-SA", "MKT-AE"):
        f *= 1.18
    if month in (4, 5, 6, 7) and category == "Beverages":
        f *= 1.15
    if month in (1, 2):
        f *= 0.92
    return f


def generate_all(seed: int = 42) -> None:
    rng = np.random.default_rng(seed)

    root = Path(__file__).resolve().parent.parent
    syn_dir = root / "data" / "synthetic"
    proc_dir = root / "data" / "processed"
    syn_dir.mkdir(parents=True, exist_ok=True)
    proc_dir.mkdir(parents=True, exist_ok=True)

    dim_date = build_dim_date()
    dim_market = build_dim_market()
    dim_product = build_dim_product()
    dim_customer = build_dim_customer(rng)
    dim_department = build_dim_department()
    dim_cost_center = build_dim_cost_center()
    dim_account = build_dim_account()
    dim_scenario = build_dim_scenario()
    fact_fx = build_fact_fx_rates(dim_date, rng)

    fx_lookup = {
        (r["period"], r["source_currency"]): (r["actual_average_rate"], r["budget_rate"], r["forecast_rate"])
        for _, r in fact_fx.iterrows()
    }
    mkt_ccy = {m["market_id"]: m["local_currency"] for m in config.MARKETS}
    mkt_share = {m["market_id"]: m["rev_share"] for m in config.MARKETS}

    # Customer weight (creates realistic top-5 concentration ~36%)
    cust_weights = {}
    for _, crow in dim_customer.iterrows():
        seg = crow["customer_segment"]
        base_w = 2.6 if "Tier 1 Key" in seg else (1.7 if "Tier 1" in seg else (1.2 if "Digital" in seg else 0.9))
        cust_weights[crow["customer_id"]] = base_w

    # Normalize customer weights within each market
    for mkt_id in mkt_ccy:
        cids = dim_customer[dim_customer["market_id"] == mkt_id]["customer_id"].tolist()
        total_w = sum(cust_weights[c] for c in cids)
        for c in cids:
            cust_weights[c] = cust_weights[c] / total_w

    # Product affinity per customer (14 SKUs per customer so ~32*14 = 448 combos/month * 60 scenario-months ~ 27k?
    # Let's do 20 SKUs per customer * 32 customers = 640 combos * (45 ACT + 12 BUD + 3 FCST + 12 BUD25 + 12 AOP) = ~53,760 rows!
    # Actually let's use all 24 active SKUs per customer (for launched SKUs) -> ~32 * 23 * 84 = ~61,800 rows in fact_sales!
    # Even better: 2 batches/month (Mid-month & Month-end) for ACT/BUD/FCST = ~105,000 rows in fact_sales!
    sales_rows = []
    tx_counter = 1

    # Target annual consolidated Gross Sales ~ INR 1,320 Cr in 2026 Budget (~110 Cr/month -> Net Revenue ~1,180 Cr)
    # Historical growth: 2023 = 0.78x, 2024 = 0.88x, 2025 = 0.96x, 2026 BUD = 1.00x, 2027 AOP = 1.11x
    yr_scale = {2023: 0.76, 2024: 0.86, 2025: 0.95, 2026: 1.04, 2027: 1.15}

    # Build period-scenario pairs to generate in fact_sales
    period_scenarios = []
    for _, drow in dim_date.iterrows():
        p = drow["fiscal_period"]
        yr = int(drow["fiscal_year"])
        if p <= config.CUTOFF_PERIOD:
            period_scenarios.append((p, yr, int(drow["month"]), int(drow["date_id"]), "ACT"))
        if yr in (2025, 2026):
            period_scenarios.append((p, yr, int(drow["month"]), int(drow["date_id"]), "BUD"))
        if yr == 2026 and p > config.CUTOFF_PERIOD:
            period_scenarios.append((p, yr, int(drow["month"]), int(drow["date_id"]), "FCST"))
        if yr == 2027:
            period_scenarios.append((p, yr, int(drow["month"]), int(drow["date_id"]), "AOP"))

    # Precompute product weights
    prod_list = dim_product.to_dict("records")
    cust_list = dim_customer.to_dict("records")

    for period, yr, mo, date_id, scen in period_scenarios:
        base_monthly_inr = 108_00_00_000 * yr_scale[yr]  # ~108 Cr/month gross sales base in 2026
        for cust in cust_list:
            mkt_id = cust["market_id"]
            ccy = mkt_ccy[mkt_id]
            act_fx, bud_fx, fcst_fx = fx_lookup[(period, ccy)]
            fx_rate = bud_fx if scen == "BUD" else (fcst_fx if scen in ("FCST", "AOP") else act_fx)

            cust_monthly_inr = base_monthly_inr * mkt_share[mkt_id] * cust_weights[cust["customer_id"]]
            active_prods = [p for p in prod_list if p["launch_date"][:7] <= period]
            per_sku_inr = cust_monthly_inr / max(len(active_prods), 1)

            for prod in active_prods:
                pid = prod["product_id"]
                cat = prod["category"]
                seas = seasonal_factor(mo, mkt_id, cat)

                # Base price & cost in local currency (converted using 2025 base FX so local price is stable)
                ref_fx = config.FX_BASE_RATES[ccy][2025]
                std_price_local = prod["standard_price"] / ref_fx
                std_cost_local = prod["standard_cost"] / ref_fx

                # Embedded Business Events (2026 Actuals & Forecast)
                vol_mult = 1.0
                price_mult = 1.0
                cost_mult = 1.0
                std_disc_rate = 0.035 if cust["channel"] in ("Modern trade", "Wholesale") else 0.020
                promo_disc_rate = 0.030 if cust["channel"] in ("Modern trade", "E-commerce") else 0.015
                ret_rate = 0.012
                rebate_rate = 0.028 if "Tier 1 Key" in cust["customer_segment"] else 0.014
                dist_cost_rate = 0.048  # ~4.8% of gross sales baseline

                if scen in ("ACT", "FCST") and yr == 2026:
                    # Event 1: Raw material inflation in Biscuits & Chocolate from Apr 2026
                    if period >= "2026-04" and cat in ("Biscuits and snacks", "Chocolate and confectionery"):
                        cost_mult *= 1.115
                    # Event 2: KSA promotional overspend May-Aug 2026
                    if mkt_id == "MKT-SA" and "2026-05" <= period <= "2026-08":
                        promo_disc_rate += 0.048
                        vol_mult *= 1.06
                    # Event 3: Higher logistics/distribution cost from Mar 2026
                    if period >= "2026-03":
                        dist_cost_rate *= 1.16
                    # Event 5: New product launch SKU-024 in Mar 2026
                    if pid == "SKU-024":
                        vol_mult *= 1.25
                        promo_disc_rate += 0.055
                    # Event 6: Beverage returns spike Jun-Jul 2026 in India & UAE
                    if cat == "Beverages" and mkt_id in ("MKT-IN", "MKT-AE") and period in ("2026-06", "2026-07"):
                        ret_rate = 0.039
                    # Event 11: Volume growth offset by lower selling price in Dairy Q2-Q3
                    if cat == "Dairy and nutrition" and "2026-04" <= period <= "2026-09":
                        vol_mult *= 1.07
                        price_mult *= 0.965
                    # Mild budget shortfall in Beverages in Saudi Arabia
                    if mkt_id == "MKT-SA" and cat == "Beverages":
                        vol_mult *= 0.91

                # Add slight deterministic noise per row
                noise = 1.0 + rng.normal(0, 0.04)
                if scen == "BUD":
                    noise = 1.0 + rng.normal(0, 0.015)

                target_gross_local = (per_sku_inr / ref_fx) * seas * vol_mult * noise
                unit_price = round(std_price_local * price_mult, 2)
                qty = max(1, int(round(target_gross_local / max(unit_price, 0.01))))

                # Split into 2 order batches per month for realistic transaction granularity (~105k+ rows)
                for batch in (1, 2):
                    b_qty = qty // 2 if batch == 1 else (qty - qty // 2)
                    if b_qty <= 0:
                        continue
                    b_date_id = date_id if batch == 1 else date_id + 14
                    gross_sales = round(b_qty * unit_price, 2)
                    std_disc = round(gross_sales * std_disc_rate, 2)
                    promo_disc = round(gross_sales * promo_disc_rate, 2)
                    returns = round(gross_sales * ret_rate, 2)
                    rebate = round(gross_sales * rebate_rate, 2)
                    net_sales = round(gross_sales - returns - std_disc - promo_disc - rebate, 2)

                    unit_cost = round(std_cost_local * cost_mult, 2)
                    mfg_cost = round(b_qty * unit_cost, 2)
                    dist_cost = round(gross_sales * dist_cost_rate, 2)

                    sales_rows.append({
                        "transaction_id": f"TX-{tx_counter:07d}",
                        "date_id": b_date_id,
                        "period": period,
                        "market_id": mkt_id,
                        "customer_id": cust["customer_id"],
                        "product_id": pid,
                        "sales_channel": cust["channel"],
                        "scenario_id": scen,
                        "quantity": b_qty,
                        "gross_unit_price": unit_price,
                        "gross_sales": gross_sales,
                        "standard_discount": std_disc,
                        "promotional_discount": promo_disc,
                        "sales_returns": returns,
                        "rebate_amount": rebate,
                        "net_sales": net_sales,
                        "unit_cost": unit_cost,
                        "manufacturing_cost": mfg_cost,
                        "distribution_cost": dist_cost,
                        "local_currency": ccy,
                        "exchange_rate": fx_rate,
                        "net_sales_inr": round(net_sales * fx_rate, 2),
                    })
                    tx_counter += 1

    fact_sales = pd.DataFrame(sales_rows)

    # --- Build fact_headcount (Monthly Dept x Market x Scenario) ---
    hc_rows = []
    dept_base_hc = {
        "DEPT-SLS": 140, "DEPT-MKT": 48, "DEPT-FIN": 38, "DEPT-HR": 22,
        "DEPT-IT": 42, "DEPT-SUP": 85, "DEPT-MFG": 310, "DEPT-PRC": 26,
        "DEPT-RND": 34, "DEPT-ADM": 30, "DEPT-LGL": 14, "DEPT-CS": 55,
    }
    dept_avg_sal_inr = {
        "DEPT-SLS": 95000, "DEPT-MKT": 115000, "DEPT-FIN": 125000, "DEPT-HR": 92000,
        "DEPT-IT": 145000, "DEPT-SUP": 88000, "DEPT-MFG": 62000, "DEPT-PRC": 98000,
        "DEPT-RND": 135000, "DEPT-ADM": 68000, "DEPT-LGL": 140000, "DEPT-CS": 58000,
    }
    for period, yr, mo, _, scen in period_scenarios:
        sal_infl = 1.0 + (yr - 2023) * 0.06
        for dept_id, base_hc in dept_base_hc.items():
            for mkt_id, share in mkt_share.items():
                ccy = mkt_ccy[mkt_id]
                act_fx, bud_fx, fcst_fx = fx_lookup[(period, ccy)]
                fx_rate = bud_fx if scen == "BUD" else (fcst_fx if scen in ("FCST", "AOP") else act_fx)

                hc = max(1, int(round(base_hc * share * (1.0 + (yr - 2023) * 0.03))))
                # Event 4: Hiring delays in IT & R&D in Q1-Q3 2026 Actuals
                if scen == "ACT" and yr == 2026 and dept_id in ("DEPT-IT", "DEPT-RND"):
                    hc = max(1, int(round(hc * 0.86)))

                avg_sal_local = round((dept_avg_sal_inr[dept_id] * sal_infl) / fx_rate, 2)
                payroll_local = round(hc * avg_sal_local * 1.14, 2)  # +14% benefits
                benefits_local = round(payroll_local - hc * avg_sal_local, 2)
                hc_rows.append({
                    "period": period,
                    "department_id": dept_id,
                    "market_id": mkt_id,
                    "opening_headcount": hc,
                    "new_hires": 1 if (mo % 4 == 0 and scen != "ACT") else 0,
                    "exits": 0,
                    "closing_headcount": hc,
                    "average_headcount": float(hc),
                    "average_salary": avg_sal_local,
                    "employee_benefits": benefits_local,
                    "payroll_cost": payroll_local,
                    "local_currency": ccy,
                    "exchange_rate": fx_rate,
                    "payroll_cost_inr": round(payroll_local * fx_rate, 2),
                    "scenario_id": scen,
                })
    fact_headcount = pd.DataFrame(hc_rows)

    # --- Build fact_capex & monthly D&A ---
    capex_rows = [
        ("CAP-001", "Bengaluru Biscuit Line Expansion", "DEPT-MFG", "MKT-IN", "2023-02-01", "2023-04-01", 185000000, 15000000, 120),
        ("CAP-002", "Automated Cold Storage Facility", "DEPT-SUP", "MKT-IN", "2023-07-15", "2023-09-01", 96000000, 8000000, 120),
        ("CAP-003", "Enterprise ERP & Analytics Core", "DEPT-IT", "MKT-IN", "2024-01-10", "2024-03-01", 54000000, 0, 60),
        ("CAP-004", "Riyadh Regional Distribution Hub", "DEPT-SUP", "MKT-SA", "2024-06-01", "2024-08-01", 72000000, 6000000, 120),
        ("CAP-005", "Chocolate Tempering & Molding Line", "DEPT-MFG", "MKT-IN", "2025-01-15", "2025-03-01", 128000000, 10000000, 120),
        ("CAP-006", "UAE Beverage Bottling Upgrade", "DEPT-MFG", "MKT-AE", "2025-05-01", "2025-07-01", 64000000, 4000000, 96),
        ("CAP-007", "UK Quality & Lab Equipment", "DEPT-RND", "MKT-UK", "2025-09-01", "2025-10-01", 24000000, 2000000, 60),
        ("CAP-008", "AI Demand Planning & Cloud Infra", "DEPT-IT", "MKT-IN", "2026-02-01", "2026-04-01", 36000000, 0, 48),
    ]
    capex_df = pd.DataFrame([
        {
            "asset_id": c[0],
            "project_name": c[1],
            "department_id": c[2],
            "market_id": c[3],
            "acquisition_date": c[4],
            "in_service_date": c[5],
            "acquisition_cost": float(c[6]),
            "residual_value": float(c[7]),
            "useful_life_months": c[8],
            "monthly_depreciation": round((c[6] - c[7]) / c[8], 2),
            "scenario_id": "ACT",
        }
        for c in capex_rows
    ])

    # --- Build fact_financials (Authoritative P&L reconciled 1:1 with fact_sales, fact_headcount, fact_capex) ---
    fin_rows = []
    rec_id = 1

    # Aggregate sales by period, market_id, scenario_id
    sales_agg = fact_sales.groupby(["period", "market_id", "scenario_id", "local_currency"], as_index=False).agg({
        "gross_sales": "sum",
        "sales_returns": "sum",
        "standard_discount": "sum",
        "promotional_discount": "sum",
        "rebate_amount": "sum",
        "manufacturing_cost": "sum",
        "distribution_cost": "sum",
        "exchange_rate": "mean",
    })

    for _, srow in sales_agg.iterrows():
        p = srow["period"]
        mkt = srow["market_id"]
        scen = srow["scenario_id"]
        ccy = srow["local_currency"]
        fx = round(float(srow["exchange_rate"]), 4)
        cc_sls = "CC-SLS-1" if mkt == "MKT-IN" else "CC-SLS-2"
        cc_sup = "CC-SUP-1" if mkt == "MKT-IN" else "CC-SUP-2"
        cc_mfg = "CC-MFG-1" if mkt == "MKT-IN" else "CC-MFG-2"

        lines = [
            ("DEPT-SLS", cc_sls, "ACC-4010", srow["gross_sales"], "sales_subledger"),
            ("DEPT-SLS", cc_sls, "ACC-4110", srow["sales_returns"], "sales_subledger"),
            ("DEPT-SLS", cc_sls, "ACC-4120", srow["standard_discount"], "sales_subledger"),
            ("DEPT-SLS", cc_sls, "ACC-4130", srow["promotional_discount"], "sales_subledger"),
            ("DEPT-SLS", cc_sls, "ACC-4140", srow["rebate_amount"], "sales_subledger"),
            ("DEPT-MFG", cc_mfg, "ACC-5010", srow["manufacturing_cost"], "sales_subledger"),
            ("DEPT-SUP", cc_sup, "ACC-6300", srow["distribution_cost"], "sales_subledger"),
        ]
        for dept, cc, acc, amt_loc, src in lines:
            fin_rows.append({
                "record_id": f"FIN-{rec_id:07d}",
                "period": p,
                "market_id": mkt,
                "department_id": dept,
                "cost_center_id": cc,
                "account_id": acc,
                "scenario_id": scen,
                "local_currency": ccy,
                "amount_local": round(float(amt_loc), 2),
                "exchange_rate": fx,
                "amount_inr": round(float(amt_loc) * fx, 2),
                "source_type": src,
            })
            rec_id += 1

    # Add Employee Expenses (ACC-6400) excluding Manufacturing direct labor (already in COGS)
    hc_non_mfg = fact_headcount[fact_headcount["department_id"] != "DEPT-MFG"]
    for _, hrow in hc_non_mfg.iterrows():
        dept = hrow["department_id"]
        mkt = hrow["market_id"]
        cc = f"CC-{dept.split('-')[1]}-{1 if mkt == 'MKT-IN' else 2}"
        fin_rows.append({
            "record_id": f"FIN-{rec_id:07d}",
            "period": hrow["period"],
            "market_id": mkt,
            "department_id": dept,
            "cost_center_id": cc,
            "account_id": "ACC-6400",
            "scenario_id": hrow["scenario_id"],
            "local_currency": hrow["local_currency"],
            "amount_local": round(float(hrow["payroll_cost"]), 2),
            "exchange_rate": round(float(hrow["exchange_rate"]), 4),
            "amount_inr": round(float(hrow["payroll_cost_inr"]), 2),
            "source_type": "headcount_subledger",
        })
        rec_id += 1

    # Add Remaining OPEX (Selling, Marketing, Admin, Tech, Other) + D&A + Non-Op + Tax
    # Calibrated as realistic ratios of Net Sales per Market x Period x Scenario
    for _, srow in sales_agg.iterrows():
        p = srow["period"]
        yr = int(p[:4])
        mkt = srow["market_id"]
        scen = srow["scenario_id"]
        ccy = srow["local_currency"]
        fx = round(float(srow["exchange_rate"]), 4)
        net_s = float(
            srow["gross_sales"] - srow["sales_returns"] - srow["standard_discount"]
            - srow["promotional_discount"] - srow["rebate_amount"]
        )
        suffix = 1 if mkt == "MKT-IN" else 2

        selling_loc = net_s * 0.042
        mktg_loc = net_s * 0.075
        admin_loc = net_s * 0.024
        tech_loc = net_s * 0.018
        other_loc = net_s * 0.008

        # Embedded 2026 Events
        if scen in ("ACT", "FCST") and yr == 2026:
            if mkt == "MKT-SA" and "2026-05" <= p <= "2026-08":
                mktg_loc *= 1.38  # KSA promotional & marketing overspend
            if mkt == "MKT-IN" and "2026-05" <= p <= "2026-08":
                tech_loc += (46_25_000 / fx)  # INR 1.85 Cr total unexpected Cloud/ERP upgrade across 4 months
            if mkt == "MKT-IN" and "2026-01" <= p <= "2026-09":
                admin_loc *= 0.88  # Admin underspend due to delayed facility projects

        # D&A from fact_capex
        da_inr = capex_df[(capex_df["market_id"] == mkt) & (capex_df["in_service_date"].str[:7] <= p)]["monthly_depreciation"].sum()
        if da_inr == 0:
            da_inr = net_s * fx * 0.015
        da_loc = da_inr / fx

        non_op_inc_loc = net_s * 0.004
        fin_cost_loc = net_s * 0.009

        opex_items = [
            ("DEPT-SLS", f"CC-SLS-{suffix}", "ACC-6100", selling_loc, "opex_ledger"),
            ("DEPT-MKT", f"CC-MKT-{suffix}", "ACC-6200", mktg_loc, "opex_ledger"),
            ("DEPT-ADM", f"CC-ADM-{suffix}", "ACC-6500", admin_loc, "opex_ledger"),
            ("DEPT-IT", f"CC-IT-{suffix}", "ACC-6600", tech_loc, "opex_ledger"),
            ("DEPT-LGL", f"CC-LGL-{suffix}", "ACC-6700", other_loc, "opex_ledger"),
            ("DEPT-FIN", f"CC-FIN-{suffix}", "ACC-7010", da_loc, "capex_subledger"),
            ("DEPT-FIN", f"CC-FIN-{suffix}", "ACC-8010", non_op_inc_loc, "treasury_ledger"),
            ("DEPT-FIN", f"CC-FIN-{suffix}", "ACC-8110", fin_cost_loc, "treasury_ledger"),
        ]
        for dept, cc, acc, amt_loc, src in opex_items:
            fin_rows.append({
                "record_id": f"FIN-{rec_id:07d}",
                "period": p,
                "market_id": mkt,
                "department_id": dept,
                "cost_center_id": cc,
                "account_id": acc,
                "scenario_id": scen,
                "local_currency": ccy,
                "amount_local": round(float(amt_loc), 2),
                "exchange_rate": fx,
                "amount_inr": round(float(amt_loc) * fx, 2),
                "source_type": src,
            })
            rec_id += 1

    fact_fin_pre = pd.DataFrame(fin_rows)

    # Compute Income Tax Expense (ACC-9010) at ~25.2% of PBT per Period x Market x Scenario
    pbt_grp = fact_fin_pre.merge(dim_account[["account_id", "reporting_sign"]], on="account_id")
    pbt_grp["signed_local"] = pbt_grp["amount_local"] * pbt_grp["reporting_sign"]
    pbt_summary = pbt_grp.groupby(["period", "market_id", "scenario_id", "local_currency", "exchange_rate"], as_index=False)["signed_local"].sum()
    for _, prow in pbt_summary.iterrows():
        pbt_loc = float(prow["signed_local"])
        tax_loc = max(0.0, round(pbt_loc * 0.252, 2))
        fx = float(prow["exchange_rate"])
        suffix = 1 if prow["market_id"] == "MKT-IN" else 2
        fin_rows.append({
            "record_id": f"FIN-{rec_id:07d}",
            "period": prow["period"],
            "market_id": prow["market_id"],
            "department_id": "DEPT-FIN",
            "cost_center_id": f"CC-FIN-{suffix}",
            "account_id": "ACC-9010",
            "scenario_id": prow["scenario_id"],
            "local_currency": prow["local_currency"],
            "amount_local": tax_loc,
            "exchange_rate": fx,
            "amount_inr": round(tax_loc * fx, 2),
            "source_type": "tax_provision",
        })
        rec_id += 1

    fact_financials = pd.DataFrame(fin_rows)

    # --- Build fact_budget (from BUD rows in fact_financials) ---
    bud_df = fact_financials[fact_financials["scenario_id"] == "BUD"].copy()
    fact_budget = pd.DataFrame({
        "budget_id": [f"BUD-{i+1:06d}" for i in range(len(bud_df))],
        "period": bud_df["period"].values,
        "department_id": bud_df["department_id"].values,
        "cost_center_id": bud_df["cost_center_id"].values,
        "market_id": bud_df["market_id"].values,
        "account_id": bud_df["account_id"].values,
        "budget_version": ["FY2026-Approved" if p.startswith("2026") else "FY2025-Approved" for p in bud_df["period"]],
        "approved_amount": bud_df["amount_local"].values,
        "budget_currency": bud_df["local_currency"].values,
        "budget_fx_rate": bud_df["exchange_rate"].values,
        "approved_amount_inr": bud_df["amount_inr"].values,
        "approved_date": ["2025-12-15" if p.startswith("2026") else "2024-12-15" for p in bud_df["period"]],
    })

    # --- Build fact_trade_spend (Promotional campaigns) ---
    ts_rows = []
    promo_id = 1
    promo_types = ["In-Store Display", "Digital Co-Op", "Volume Rebate", "Festive Bundle", "New Launch Sampling"]
    for p in [f"2026-{m:02d}" for m in range(1, 10)]:
        for mkt_id in mkt_ccy:
            ccy = mkt_ccy[mkt_id]
            act_fx, bud_fx, _ = fx_lookup[(p, ccy)]
            mkt_custs = dim_customer[dim_customer["market_id"] == mkt_id]["customer_id"].tolist()[:3]
            for cid in mkt_custs:
                pid = prod_list[promo_id % len(prod_list)]["product_id"]
                planned = round((1200000 * mkt_share[mkt_id]) / bud_fx, 2)
                actual = round(planned * (1.35 if (mkt_id == "MKT-SA" and "2026-05" <= p <= "2026-08") else rng.uniform(0.90, 1.08)), 2)
                committed = round(planned * 0.12, 2)
                ts_rows.append({
                    "promotion_id": f"PRM-{promo_id:05d}",
                    "customer_id": cid,
                    "product_id": pid,
                    "market_id": mkt_id,
                    "period": p,
                    "activity_type": promo_types[promo_id % len(promo_types)],
                    "planned_spend": planned,
                    "actual_spend": actual,
                    "committed_spend": committed,
                    "approved_budget": planned,
                    "accrued_amount": round(actual * 0.92, 2),
                    "claim_amount": round(actual * 0.85, 2),
                    "promotion_start": f"{p}-01",
                    "promotion_end": f"{p}-28",
                    "local_currency": ccy,
                    "actual_spend_inr": round(actual * act_fx, 2),
                    "scenario_id": "ACT",
                })
                promo_id += 1
    fact_trade_spend = pd.DataFrame(ts_rows)

    # --- Build fact_forecast (Snapshots for backtesting without future leakage) ---
    fcst_rows = []
    fid = 1
    # Latest Forecast (FCST created 2026-09-30 for 2026-10..2026-12)
    fcst_sub = fact_financials[fact_financials["scenario_id"] == "FCST"]
    for _, r in fcst_sub.iterrows():
        fcst_rows.append({
            "forecast_id": f"FCS-{fid:06d}",
            "forecast_version": "LE-2026-09",
            "forecast_creation_date": "2026-09-30",
            "target_period": r["period"],
            "market_id": r["market_id"],
            "account_id": r["account_id"],
            "department_id": r["department_id"],
            "forecast_amount": r["amount_inr"],
            "forecast_method": "Driver-Based FP&A",
            "scenario_id": "FCST",
        })
        fid += 1

    # Historical Snapshots (FCST_Q1 created 2026-03-31 targeting 2026-04..2026-09; FCST_Q2 created 2026-06-30 targeting 2026-07..2026-09)
    # Strictly derived from prior closed actuals + budget trend (zero future leakage)
    act_2026 = fact_financials[(fact_financials["scenario_id"] == "ACT") & (fact_financials["period"].str.startswith("2026"))]
    for ver, cdate, start_p, scen_id, bias in [
        ("LE-2026-03", "2026-03-31", "2026-04", "FCST_Q1", 1.025),
        ("LE-2026-06", "2026-06-30", "2026-07", "FCST_Q2", 1.012),
    ]:
        bud_slice = fact_financials[(fact_financials["scenario_id"] == "BUD") & (fact_financials["period"] >= start_p) & (fact_financials["period"] <= "2026-09")]
        for _, r in bud_slice.iterrows():
            fcst_rows.append({
                "forecast_id": f"FCS-{fid:06d}",
                "forecast_version": ver,
                "forecast_creation_date": cdate,
                "target_period": r["period"],
                "market_id": r["market_id"],
                "account_id": r["account_id"],
                "department_id": r["department_id"],
                "forecast_amount": round(float(r["amount_inr"]) * bias, 2),
                "forecast_method": "Seasonal Run-Rate",
                "scenario_id": scen_id,
            })
            fid += 1
    fact_forecast = pd.DataFrame(fcst_rows)

    # --- Build fact_business_events ---
    events = [
        ("EVT-001", "2026-04-01", "Cost Inflation", "MKT-IN", "SKU-001", "DEPT-MFG", "Cocoa, wheat & dairy input inflation (+11.5% unit COGS) in Biscuits & Chocolate", -18500000, "COGS Variance Report"),
        ("EVT-002", "2026-05-01", "Promo Overspend", "MKT-SA", "SKU-013", "DEPT-MKT", "Aggressive Modern Trade & E-Commerce discounting in Saudi Arabia (+38% marketing/promo)", -9200000, "KSA Trade Spend Tracker"),
        ("EVT-003", "2026-03-01", "Logistics Surge", "MKT-AE", "", "DEPT-SUP", "Ocean freight & last-mile distribution surcharge (+16% distribution cost)", -6400000, "Supply Chain Freight Ledger"),
        ("EVT-004", "2026-02-01", "Hiring Delay", "MKT-IN", "", "DEPT-IT", "IT & R&D hiring delays in Q1-Q3 2026 creating favourable payroll variance (-14% HC)", 7800000, "HR Headcount Reconciliation"),
        ("EVT-005", "2026-03-01", "Product Launch", "MKT-IN", "SKU-024", "DEPT-MKT", "Launch of Aurevia Crunch Oat Cookies 200g with introductory sampling & promo", -2100000, "New SKU P&L Tracker"),
        ("EVT-006", "2026-06-01", "Quality Returns", "MKT-IN", "SKU-013", "DEPT-CS", "Beverage batch packaging issue raising returns rate to 3.9% in India & UAE", -3800000, "Sales Returns Credit Notes"),
        ("EVT-007", "2026-05-15", "Unbudgeted IT", "MKT-IN", "", "DEPT-IT", "Unexpected Cloud & ERP security upgrade (INR 1.85 Cr across May-Aug 2026)", -18500000, "IT Infrastructure PO Log"),
        ("EVT-008", "2026-04-01", "Price-Volume Tradeoff", "MKT-IN", "SKU-019", "DEPT-SLS", "Dairy & Nutrition volume +7% offset by -3.5% net realization pressure", -1400000, "PVM Revenue Bridge"),
        ("EVT-009", "2026-01-01", "Project Deferral", "MKT-IN", "", "DEPT-ADM", "Administration facility refurbishment deferred (-12% Admin spend)", 3100000, "Admin Cost Centre Report"),
        ("EVT-010", "2026-01-01", "FX Movement", "MKT-UK", "", "DEPT-FIN", "GBP & SGD appreciation vs frozen budget FX rates boosting INR consolidation", 4900000, "FX Translation Bridge"),
    ]
    fact_business_events = pd.DataFrame([
        {
            "event_id": e[0],
            "event_date": e[1],
            "event_type": e[2],
            "market_id": e[3],
            "product_id": e[4],
            "department_id": e[5],
            "event_description": e[6],
            "expected_financial_impact": float(e[7]),
            "evidence_reference": e[8],
        }
        for e in events
    ])

    tables = {
        "dim_date": dim_date,
        "dim_market": dim_market,
        "dim_product": dim_product,
        "dim_customer": dim_customer,
        "dim_department": dim_department,
        "dim_cost_center": dim_cost_center,
        "dim_account": dim_account,
        "dim_scenario": dim_scenario,
        "fact_fx_rates": fact_fx,
        "fact_sales": fact_sales,
        "fact_financials": fact_financials,
        "fact_budget": fact_budget,
        "fact_headcount": fact_headcount,
        "fact_trade_spend": fact_trade_spend,
        "fact_forecast": fact_forecast,
        "fact_capex": capex_df,
        "fact_business_events": fact_business_events,
    }

    for name, df in tables.items():
        df.to_csv(syn_dir / f"{name}.csv", index=False)
        df.to_parquet(proc_dir / f"{name}.parquet", index=False)
        print(f"Generated {name}: {len(df):,} rows")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate synthetic BudgetLens FP&A dataset")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducibility")
    args = parser.parse_args()
    generate_all(seed=args.seed)
