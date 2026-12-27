# Data Discovery Report — BudgetLens

## 1. Objective
Before designing the synthetic financial model for **Aurevia Consumer Products (ACP)**, we conducted a structured discovery exercise across three areas:
1. Public FMCG financial performance benchmarks (to calibrate realistic margins, cost structures, and seasonality).
2. Open/public retail & financial datasets (to evaluate whether any external dataset can serve directly or as a reference).
3. Historical foreign exchange rates (INR per unit of SAR, AED, SGD, GBP, USD) for multi-market consolidation.

## 2. Evaluation of Public Datasets

| Dataset | Publisher | Coverage | Granularity | License / Terms | Decision & Rationale |
|---|---|---|---|---|---|
| **Power BI Financial Sample** (`Financial Sample.xlsx`) | Microsoft Learn | 2013–2014 (16 months) | Segment/Country/Product summary | Microsoft educational/tutorial sample | **Rejected as primary source**: Only 700 rows, lacks department/cost-centre P&L, headcount, trade spend, and multi-year rolling forecast history. Used only as structural inspiration for segment/discount columns. |
| **UCI Online Retail** | UCI ML Repository (Dr. Daqing Chen) | 2010–2011 | Invoice line items (UK non-store retail) | CC BY 4.0 | **Rejected as primary source**: UK giftware e-commerce only, lacks FMCG categories, approved budgets, OPEX by department, and 2023–2026 timeline. |
| **Kaggle Retail / FP&A Samples** | Various community authors | Varies | Transaction or summary | Mixed / often unclear redistribution rights | **Rejected**: Unclear licensing and lack of integrated P&L + Budget + Headcount + Trade Spend + Capex + FX tables. |
| **FMCG Annual Reports (HUL, Nestlé India, Britannia)** | Public Investor Relations | FY2024–FY2025 | Consolidated & standalone annual statements | Public regulatory filings (reference only) | **Used as calibration benchmarks only**: Grounded ACP's gross margin (~46–50%), EBITDA margin (~18–22%), A&P spend (~8–10%), and commodity inflation dynamics. No statements copied. |

## 3. Conclusion
No single public dataset provides an integrated, license-clean, multi-market FMCG star schema linking transaction-level sales, trade spend, departmental OPEX, headcount, capex, FX rates, approved budgets, and historical forecast snapshots. Therefore, **BudgetLens uses a deterministic, seed-reproducible Python synthetic data pipeline (`scripts/generate_data.py --seed 42`)** calibrated against public FMCG benchmarks and historical INR FX averages.
