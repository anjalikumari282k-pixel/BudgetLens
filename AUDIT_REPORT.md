# Independent Audit Report — BudgetLens

**Audit Date**: 2026-12-27  
**Audit Scope**: Full 25-point verification of BudgetLens against `PROJECT_SPEC.md`  
**Overall Verdict**: **PASS** (0 Critical, 0 High, 3 Medium/Low findings identified and remediated; 2 informational observations noted)

---

## 1. Executive Summary
An independent end-to-end audit was performed across the Python/DuckDB data pipeline, 10 SQL scripts, TypeScript financial engine, 14-sheet Excel workbook, React/ECharts frontend (all 9 routes), and Playwright browser execution. Independent recalculation from raw `data/synthetic/fact_financials.csv` matched the browser Executive Overview KPIs (`₹956.05 Cr` Net Revenue, `43.5%` Gross Margin, `₹286.92 Cr` OPEX, `₹129.12 Cr` EBITDA, `₹88.26 Cr` Net Income) and the Excel `Historical Actuals` tab (`0.0000 INR` difference).

---

## 2. 25-Point Audit Verification Matrix

| # | Audit Area | Method & Evidence | Status |
|---|---|---|---|
| 1 | Financial statement reconciliation | Independent Python CSV sum (`956.05 Cr` Net Rev, `129.12 Cr` EBITDA, `88.26 Cr` NI) matches UI & Excel (`0.0000 INR` diff). | **PASS** |
| 2 | Budget variance mathematics | `financialEngine.test.ts` Tests 1–4 verify `Actual - Budget`, `ABS(Budget)` denominator, and `N/M` on zero budget. | **PASS** |
| 3 | Expense favourability classification | `classifyFavourability` separates arithmetic sign from `Higher`/`Lower` direction; tested on over/under-spend. | **PASS** |
| 4 | Revenue & margin calculations | Gross-to-Net reconciliation max diff `0.000000`; GM% & EBITDA% verified against independent Python calculation. | **PASS** |
| 5 | Price-volume-mix reconciliation | `computePvmBridge` reconciles Volume + Mix + Price + New SKU + FX to Actual Revenue (`diff < 1e-6`). | **PASS** |
| 6 | Currency conversion | Multi-market views prevent summing unconverted local currencies; Constant Currency uses frozen budget FX rates. | **PASS** |
| 7 | Forecast accuracy calculations | `runRollingBacktest` computes MAE, RMSE, WAPE, `1 - WAPE`, and Bias % without silently capping negative accuracy. | **PASS** |
| 8 | Time-series data leakage | Verified `0` rows in `fact_forecast.csv` where `target_period <= forecast_creation_date`; rolling-origin backtest is strictly causal. | **PASS** |
| 9 | Scenario calculation accuracy | `forecastAndScenario.test.ts` verifies Q4-only driver shocks and bisection Goal Seek solver. | **PASS** |
| 10 | Historical actuals preservation | Closed periods (`2026-01`..`2026-09`) remain immutable under all scenario slider changes. | **PASS** |
| 11 | Financial materiality classification | Dual-gate thresholds (Critical/High/Moderate/Unbudgeted) configurable in UI (`BudgetActualPage.tsx`). | **PASS** |
| 12 | SQL join duplication | `sql/04_budget_variance.sql` total (`2017.10 Cr`) matches raw CSV sum (`diff = 0.0000`). | **PASS** |
| 13 | Data quality & referential integrity | `validate_data.py` & `pytest` pass all 12 checks (0 duplicate PKs, 0 orphan FKs, positive FX, cut-off compliance). | **PASS** |
| 14 | Excel reconciliation | `BudgetLens_Financial_Model.xlsx` (14 sheets) `Historical Actuals` matches CSV (`0.0000 INR` diff) and includes `Validation Checks` formulas. | **PASS** |
| 15 | Management commentary accuracy | `insightEngine.ts` computes all figures dynamically from filtered state and labels output `Rule-based financial analysis`. | **PASS** |
| 16 | Dashboard functionality | All 9 routes verified via Playwright (`tests/e2e/app.spec.ts`) with 0 console errors and 0 `NaN`/`Infinity`. | **PASS** |
| 17 | Drill-down functionality | Verified Management P&L Account Drill-Down side panel opens with methodology, trend, market & dept breakdown. | **PASS** |
| 18 | Filters & buttons | Verified Market filter, Reset filters, Theme toggle, and Scenario presets in Playwright. | **PASS** |
| 19 | File exports | CSV/Excel exports sanitize leading `=`, `+`, `-`, `@` characters against formula injection (`src/utils/export.ts`). | **PASS** |
| 20 | Mobile responsiveness | Verified `390x844` mobile viewport and navigation drawer in Playwright (`screenshots/10_mobile_drawer.png`). | **PASS** |
| 21 | Accessibility | Semantic HTML, `aria-label` attributes, keyboard-focusable KPI cards, chart `Table` toggle, `prefers-reduced-motion` CSS. | **PASS** |
| 22 | Production build | `tsc --noEmit` (0 errors) and `vite build` (`dist/` built in 2.12s). | **PASS** |
| 23 | Performance | Route-level `React.lazy` code-splitting; pre-aggregated JSON extracts (`10.7 MB` total across all extracts, loaded once). | **PASS** |
| 24 | Documentation accuracy | `README.md`, `BUSINESS_CASE.md`, `INTERVIEW_GUIDE.md`, `TEST_RESULTS.md`, and `PROJECT_STATUS.md` match verified outputs. | **PASS** |
| 25 | Portfolio suitability | Clear branding, discreet synthetic data badge, Anjali Kumari bio & portfolio link, and zero fabricated claims. | **PASS** |

---

## 3. Issues Identified & Remediated During Audit

| ID | Severity | Finding | Remediation |
|---|---|---|---|
| AUD-01 | **Medium** | `CostCentrePage.tsx` lacked an overdraft guard preventing budget reallocation transfers larger than a department's revised budget. | Added validation in `handleReallocate` blocking transfers exceeding `sourceDept.revisedBudget` with user-facing error text. |
| AUD-02 | **Medium** | `ScenarioPlanningPage.tsx` was missing the **EBITDA Movement Waterfall** chart (`Budget -> Base LE -> Custom`) specified in Section 19. | Added `FY26 EBITDA Movement Waterfall` ECharts visualization to `ScenarioPlanningPage.tsx`. |
| AUD-03 | **Low** | `MethodologyPage.tsx` lacked an in-page visual summary of the Star Schema & Data Lineage flow (Section 21). | Added the 4-stage `Star Schema & Data Lineage` card grid to `MethodologyPage.tsx`. |

### Informational Observations (No Code Defect)
- **Single-Market Foreign Currency Display**: When filtering to a single non-INR market (e.g., `MKT-SA`) and switching display currency to `SAR`, `formatMoney` translates consolidated INR back to `SAR` using `selectedPeriod`'s average FX rate rather than summing historical monthly local currency directly. Standard INR and USD consolidation is unaffected.
- **Lighthouse Score**: Automated Lighthouse CLI audit was not run in this environment; production bundle chunks are code-split via Vite `manualChunks` and `React.lazy`.

---

## 4. Final Post-Fix Verification Evidence
- `npm run lint` (`tsc --noEmit`): **0 errors**
- `npm run test` (`vitest run`): **13/13 passed**
- `npm run build` (`tsc -b && vite build`): **Succeeded (2.12s)**
- `.venv/bin/pytest tests/data/test_data_pipeline.py`: **1/1 passed**
- `npm run test:e2e` (`playwright test`): **2/2 passed**
