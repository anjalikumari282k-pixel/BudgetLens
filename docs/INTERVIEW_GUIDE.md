# Interview Preparation Guide — BudgetLens (For Anjali Kumari)

## 1. 30-Second Explanation (For Recruiters)
"I built **BudgetLens**, an interactive FP&A web application using Python, SQL (DuckDB), React, and TypeScript. It models a fictional FMCG company's Management P&L, Budget vs Actual variance analysis, Price-Volume-Mix revenue bridge, rolling forecasts with backtesting, and what-if scenario planning—all backed by a reconciled star schema and a 14-sheet formula-driven Excel model."

## 2. 2-Minute Explanation (For Hiring Managers)
"In commercial finance, teams spend too much time reconciling spreadsheets instead of diagnosing why margins moved. I designed BudgetLens to simulate a complete FP&A workflow for a multi-market FMCG business. On the backend data pipeline, Python generates 122,000+ sales transactions and reconciles them 1:1 with the Management P&L, headcount, capex, and FX tables in DuckDB. In the browser, TypeScript runs the financial engine—supporting YTD/QTD/MTD time intelligence, constant-currency FX decomposition, Price-Volume-Mix bridges, 6 rolling forecast methods with out-of-sample WAPE backtesting, and a Goal Seek scenario planner that keeps closed actuals locked."

## 3. 5-Minute Technical Walkthrough
1. **Data Engineering (`scripts/generate_data.py`, `sql/*.sql`)**: Deterministic `--seed 42` star schema (8 dimensions, 9 facts) validated with `validate_data.py` and 10 DuckDB SQL scripts.
2. **Financial Engine (`src/features/financial-engine/`)**: Separates arithmetic variance from favourability, handles zero/negative budgets (`N/M`), prevents multi-currency addition, and reconciles PVM bridges.
3. **Forecasting & Scenarios (`src/features/forecasting/`, `src/features/scenarios/`)**: Causal rolling-origin backtesting + Q4-only scenario simulation + bisection Goal Seek.
4. **Companion Assets**: 14-sheet `BudgetLens_Financial_Model.xlsx` with `SUMIFS` & validation checks, plus Power BI DAX measures.

---

## 4. Financial Interview Questions (25 Q&As)
1. **Why did you build BudgetLens?** To demonstrate end-to-end FP&A execution—data modelling, variance analysis, forecasting, and executive storytelling—in a live, auditable tool.
2. **Difference between a budget and a forecast?** A budget is the approved annual financial plan (frozen baseline); a forecast (Latest Estimate) is an updated projection combining closed actuals with remaining-period expectations.
3. **What is a rolling forecast?** A forecast that continuously updates remaining periods as each month closes, rather than waiting for the annual budget cycle.
4. **How is Latest Estimate calculated?** `LE = Closed Period Actuals (Jan–Sep) + Remaining Period Forecast (Oct–Dec)`.
5. **How did you determine materiality?** Dual-gate thresholds combining percentage deviation and absolute INR impact (e.g., Critical >= 15% AND >= ₹10 lakh).
6. **How do you classify favourable variances?** Revenue/profit above budget = Favourable; expenses below budget = Favourable. Arithmetic sign and business favourability are kept separate.
7. **How did you calculate Price-Volume-Mix (PVM)?** Volume = `(Q1-Q0)*Σ(s0*p0)`, Mix = `Q1*Σ((s1-s0)*p0)`, Price = `Σ(q1*(p1-p0))`, with New SKUs and FX isolated separately so the bridge reconciles 1:1.
8. **How did you prevent double counting?** `fact_sales` aggregates directly into Revenue, Deductions, COGS, and Distribution in `fact_financials`, and Manufacturing labour is excluded from OPEX `ACC-6400` because it sits in COGS.
9. **How did you calculate FX variance?** Constant Currency = `Local Actual * Budget FX Rate`. `Operational Variance = Constant Currency - Budget`; `FX Variance = Reported Actual INR - Constant Currency`.
10. **Why can an expense underspend be a business risk?** Underspending due to hiring delays or deferred maintenance/IT projects often signals delivery bottlenecks or future catch-up spend rather than permanent efficiency.
11. **How do you identify EBITDA deterioration drivers?** Using the EBITDA bridge: decompose Net Revenue variance, COGS (gross margin bps) variance, and departmental OPEX variances.
12. **How does scenario planning support decisions?** It quantifies upside/downside exposure on open forecast months without corrupting closed actuals, and Goal Seek shows the exact lever change needed to hit targets.
13. **Why compare YTD actuals to YTD budget instead of full-year budget?** Comparing 9 months of actuals to 12 months of budget understates utilization; equivalent-period comparison is mandatory.
14. **What is `N/M` and when do you use it?** "Not Meaningful"—used when budget or prior-year baseline is zero, preventing `Infinity` or `NaN`.
15. **How do you handle negative values in financial tables?** Displayed in parentheses, e.g., `(₹12.35 Cr)`, per accounting convention.
16. **What is Contribution Margin vs Net Profit?** Contribution Margin (`Net Revenue - COGS - Distribution`) measures commercial profitability before corporate/shared OPEX, whereas Net Profit deducts all OPEX, D&A, interest, and tax.
17. **Why isolate Trade Spend & Rebates in Gross-to-Net?** High gross sales can hide heavy discounting or rebates; Gross-to-Net exposes true price realization.
18. **What is Uncommitted Budget?** `Approved Budget - Actual Spend - Outstanding Commitments`. It prevents overspending funds already earmarked in open POs.
19. **Why preserve total approved budget during reallocation?** Departmental transfers shift spending authority without inflating company-wide cost targets.
20. **What is Forecast Bias?** `SUM(Forecast - Actual) / SUM(|Actual|) * 100`. Positive bias means systematic over-forecasting; negative means under-forecasting.
21. **Why is WAPE preferred over MAPE in FP&A?** MAPE explodes when individual SKU/month actuals are near zero; WAPE weights errors by actual volume.
22. **What is customer concentration risk?** Relying on a small group of customers (e.g., top 5 accounts >35% of revenue) where margin pressure or churn heavily impacts results.
23. **How does Capex flow into the P&L?** Acquisition cost sits on the Balance Sheet (asset register), while straight-line monthly depreciation flows into P&L `ACC-7010` (below EBITDA, inside EBIT).
24. **What is common-size P&L analysis?** Expressing every P&L line as a percentage of Net Revenue to compare cost structures across markets or periods.
25. **What would change in a real enterprise deployment?** Live ERP/GL connectors, role-based access control, Balance Sheet & Cash Flow statements, and multi-user workflow approvals.

---

## 5. Technical Interview Questions (20 Q&As)
1. **Why SQL?** Ideal for set-based aggregations, window functions (`LAG`, `SUM OVER`, `DENSE_RANK`), and auditable financial reconciliations.
2. **What is a star schema?** A central fact table (measurable events) surrounded by denormalized dimension tables (who, what, where, when).
3. **Fact vs Dimension table?** Fact tables store numeric metrics at a defined grain; dimension tables store descriptive attributes used for filtering and grouping.
4. **Why Python?** Reproducible synthetic data generation (`NumPy`/`Pandas`), statistical forecasting, automated validation (`Pytest`), and Excel workbook generation (`OpenPyXL`).
5. **What is a window function?** A SQL calculation across related rows without collapsing them (e.g., `SUM(...) OVER (PARTITION BY fiscal_year ORDER BY period)` for YTD running totals).
6. **How did you generate the dataset?** Deterministically with `np.random.default_rng(42)` linking volume, discounts, COGS, headcount, FX, and 10 embedded business events.
7. **How did you evaluate forecasts?** Rolling-origin out-of-sample backtesting across 9 closed months.
8. **What is data leakage?** Accidentally using future information (e.g., Oct actuals) when training or evaluating a historical forecast. Prevented by strict cut-off slicing.
9. **What is WAPE?** Weighted Absolute Percentage Error: `SUM(|Actual - Forecast|) / SUM(|Actual|)`.
10. **Why a static web app?** Zero server cost, instant CDN delivery on Cloudflare Pages, and client-side TypeScript recalculation without Python runtime dependencies.
11. **How are scenarios stored?** Locally in the browser via `localStorage`, keeping user inputs private on their device.
12. **How do you ensure financial accuracy?** Automated `Pytest` data reconciliations + `Vitest` unit tests covering all core formulas and edge cases.
13. **Why DuckDB?** Fast in-process analytical SQL engine that queries Parquet files directly with zero database server setup.
14. **How did you prevent CSV formula injection?** `sanitizeCell` prefixes any string starting with `=`, `+`, `-`, or `@` with a single quote before export.
15. **How did you optimize bundle performance?** Route-level `React.lazy` code-splitting and pre-aggregated browser JSON extracts instead of raw 122k-row CSVs.
16. **How does Zustand help?** Lightweight reactive state store keeping global filters (Period, Horizon, Market, Currency, Unit) synchronized across all 9 pages.
17. **Why Apache ECharts?** Supports financial waterfalls, scatter matrices, combo charts, and responsive canvas resizing cleanly.
18. **How is the Excel model validated?** Cross-sheet `SUMIFS`, `IFERROR`, and a dedicated `Validation Checks` tab verifying zero P&L discrepancies.
19. **How does Goal Seek work?** Bisection numerical solver over bounded driver ranges, reporting infeasibility explicitly when a target cannot be met.
20. **How is CI configured?** GitHub Actions workflow running Python data generation/validation, DuckDB SQL checks, `tsc --noEmit`, `vitest`, and `vite build`.

---

## 6. Learning Plan (Files to Study)
- Financial logic: `src/features/financial-engine/pnl.ts`, `variance.ts`, `pvm.ts`, `fx.ts`
- SQL analytics: `sql/03_financial_statements.sql` through `sql/10_fx_analysis.sql`
- Data pipeline: `scripts/generate_data.py`, `scripts/validate_data.py`
- Forecasting & Scenarios: `src/features/forecasting/forecastEngine.ts`, `src/features/scenarios/scenarioEngine.ts`
