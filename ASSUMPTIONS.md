# ASSUMPTIONS.md

Material engineering, financial, and data assumptions made during the development of **BudgetLens**:

1. **Synthetic Data Foundation**: No public dataset provides an integrated multi-market FMCG star schema with transaction-level sales, departmental OPEX, headcount, trade spend, capex, approved budgets, and historical forecast snapshots under a permissive license. All ACP financial records are generated deterministically via `scripts/generate_data.py --seed 42`, calibrated to FY2025 public benchmarks (HUL, Nestlé India, Britannia) and 2023–2025 INR FX averages.
2. **Static Browser Architecture**: The hosted web application is 100% static (Cloudflare Pages / Vercel / GitHub Pages compatible) with no Python backend required at runtime. Python runs during build/data-prep to generate `public/data/*.json` extracts, `data/processed/*.parquet` & DuckDB database, and `public/downloads/BudgetLens_Financial_Model.xlsx`. All interactive browser recalculations (filtering, FX conversion, PVM bridge, forecasting, scenario simulation, goal seek) run in TypeScript.
3. **Closed Period Cut-off**: 30 September 2026 (`2026-09`) is the latest closed actual period. Oct–Dec 2026 are forecast periods; 2027 is the Annual Operating Plan (AOP). Closed actuals are immutable under scenario adjustments.
4. **Currency & Rounding**: Calculations use unrounded floating-point values (or minor-unit precision) and round only at display time. Multi-market views default to consolidated INR; single-market views allow local currency or INR.
5. **No Paid APIs / Auth**: All core features, including the deterministic Management Insights engine, work offline without API keys or login.
