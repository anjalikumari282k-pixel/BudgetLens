# Data Licenses & Usage Rights

## 1. Synthetic Dataset (Primary Application Data)
- **Dataset**: Aurevia Consumer Products (ACP) Synthetic FP&A Dataset (`data/synthetic/`, `public/data/`)
- **Creator**: Generated via `scripts/generate_data.py` for the BudgetLens portfolio project by Anjali Kumari.
- **License**: MIT License (same as repository). Freely redistributable for portfolio, educational, and demonstration purposes.

## 2. External Calibration References
- **Public FMCG Benchmarks (HUL, Nestlé India, Britannia)**: Used strictly as high-level industry margin/cost-ratio calibration references. No raw tables, proprietary filings, or verbatim financial statements are redistributed.
- **FX Reference Rates**: Used only to inform plausible monthly average FX curves in the synthetic `fact_fx_rates` table.

## 3. Excluded External Datasets
- **UCI Online Retail (CC BY 4.0)**: Evaluated and excluded from the application dataset (no redistribution required).
- **Microsoft Power BI Financial Sample**: Evaluated and excluded from the application dataset.
