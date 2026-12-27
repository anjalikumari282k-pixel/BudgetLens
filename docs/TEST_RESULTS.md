# Test & Verification Results — BudgetLens

## 1. Data Quality & Financial Reconciliations (`pytest tests/data/test_data_pipeline.py`)
- **Result**: **1/1 passed** (12 underlying checks in `scripts/validate_data.py`):
  - Unique PKs: `fact_sales` (122,816 rows), `fact_financials` (11,340 rows), `fact_budget` (3,240 rows) — **PASS**
  - Foreign key integrity (Market, Product, Customer) — **PASS (0 orphans)**
  - Positive FX rates & no actuals past `2026-09` cut-off — **PASS**
  - `fact_sales` Gross-to-Net reconciliation — **PASS (max diff 0.000000)**
  - `fact_sales` vs `fact_financials` Net Revenue (2026 YTD) — **PASS (diff ₹0.17)**
  - `fact_headcount` vs `ACC-6400` Employee Expenses — **PASS (diff ₹0.00)**
  - `fact_budget` vs `fact_financials` BUD — **PASS (diff ₹0.00)**

## 2. DuckDB SQL Execution (`scripts/run_sql.py`)
- **Result**: All 10 SQL scripts (`sql/01_create_schema.sql` through `sql/10_fx_analysis.sql`) executed with exit code 0.

## 3. TypeScript & Vitest (`npm run lint && npm run test`)
- `tsc --noEmit`: **PASS (0 errors)**
- `vitest run`: **13/13 passed** (`tests/financial/financialEngine.test.ts` 10/10 + `tests/unit/forecastAndScenario.test.ts` 3/3).

## 4. Production Build (`npm run build`)
- `tsc -b && vite build`: **PASS (built in 2.16s to `dist/`)**.

## 5. Browser / E2E Testing (`npm run test:e2e`)
- `playwright test`: **2/2 passed** (4.4s desktop + 0.56s mobile):
  - All 9 routes rendered cleanly at `1440x900` with **0 console/page errors**, no `NaN`/`Infinity`, working Market filter & Reset, and working Management P&L Account Drill-Down.
  - Mobile viewport (`390x844`) verified with working navigation drawer.
  - 10 screenshots captured in `screenshots/` (`01_executive_overview.png` through `10_mobile_drawer.png`) and visually inspected.
