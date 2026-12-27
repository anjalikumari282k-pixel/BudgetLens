# BudgetLens
**Financial clarity. Better decisions.**

An interactive, static-deployable **Enterprise FP&A, Budgeting, Forecasting, and Financial Analytics Platform** built as an independent portfolio project by **Anjali Kumari** (Commercial Finance Analyst · CMA USA Candidate).

> **Interactive Demo · Synthetic Financial Data**: All figures represent the fictional multinational FMCG company **Aurevia Consumer Products (ACP)** (HQ: Bengaluru, India; Cut-off: 30 September 2026) and are deterministically generated via Python (`--seed 42`).

---

## Business Problem & Objectives
FP&A teams frequently struggle with fragmented spreadsheets, disconnected commercial sub-ledgers, manual variance commentary, and slow what-if scenario modelling. **BudgetLens** unifies:
1. **Descriptive Analytics**: Consolidated Management P&L, KPIs, and multi-market performance (India, Saudi Arabia, UAE, UK, Singapore).
2. **Diagnostic Analytics**: Equivalent-period Budget vs Actual variance decomposition, configurable materiality rules, Price-Volume-Mix (PVM) bridge, and FX operational vs translation splits.
3. **Predictive Analytics**: 6 statistical & driver-based rolling forecasting methods with strictly causal rolling-origin backtesting (`MAE`, `RMSE`, `WAPE`, `Forecast Bias %`).
4. **Prescriptive Decision Support**: What-if scenario simulator (preserving closed YTD actuals), 2D sensitivity matrix, Tornado chart, Goal Seek solver, and budget reallocation tool.
5. **Automated Management Reporting**: Rule-based, numerically grounded commentary engine, printable 10-section Management Reporting Pack, and a 14-sheet formula-driven Excel model (`BudgetLens_Financial_Model.xlsx`).

---

## Architecture & Data Flow

### Data Pipeline
```mermaid
flowchart LR
  A["scripts/config.py"] --> B["scripts/generate_data.py --seed 42"]
  B --> C["data/synthetic/*.csv (122k+ sales rows)"]
  B --> D["data/processed/*.parquet"]
  D --> E["DuckDB + sql/*.sql (10 queries)"]
  D --> F["scripts/validate_data.py"]
  D --> G["scripts/build_browser_data.py"]
  D --> H["scripts/generate_excel.py"]
  G --> I["public/data/*.json"]
  H --> J["public/downloads/BudgetLens_Financial_Model.xlsx"]
```

### Star Schema Data Model
```mermaid
erDiagram
  dim_market ||--o{ fact_financials : market_id
  dim_department ||--o{ fact_financials : department_id
  dim_cost_center ||--o{ fact_financials : cost_center_id
  dim_account ||--o{ fact_financials : account_id
  dim_scenario ||--o{ fact_financials : scenario_id
  dim_product ||--o{ fact_sales : product_id
  dim_customer ||--o{ fact_sales : customer_id
  dim_market ||--o{ fact_sales : market_id
```

### Application Architecture
```mermaid
flowchart TD
  UI["React 18 + TypeScript + Tailwind + ECharts"] --> Store["Zustand Store (Filters, Scenarios, Reallocations)"]
  Store --> Engine["TypeScript Financial Engine (P&L, Variance, PVM, FX, Forecast, Goal Seek)"]
  Engine --> StaticData["Static JSON Extracts (public/data/*.json)"]
```

---

## Key Simulated Case Study Findings (YTD Sep 2026)
*(Explicitly simulated findings from `--seed 42`)*:
- **Gross Margin Compression**: Biscuits & snacks gross margin compressed by **-564.8 bps** YoY (46.23% → 40.58%) and Chocolate by **-417.7 bps** due to embedded raw material inflation from Apr 2026.
- **Supply Chain & Promo Overruns**: Supply Chain distribution expenses ran **+15.78% unfavourable** (`113.13%` budget utilization) and Promotional Discounts ran **+27.81% unfavourable** driven by KSA promotional overspend.
- **FX Masking Operational Shortfall**: In Saudi Arabia, an operational revenue variance of **-₹1.05 Cr** was masked by a **+₹2.16 Cr** FX translation tailwind.
- **Favourable Hiring Delay Offset**: IT & R&D hiring delays created favourable payroll variance, partially offsetting an unbudgeted **₹1.85 Cr** Cloud/ERP security upgrade.

---

## Technology Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Apache ECharts, Zustand, Lucide Icons, SheetJS (`xlsx`)
- **Data Engineering & SQL**: Python 3.9+, Pandas, NumPy, DuckDB, PyArrow, OpenPyXL, Statsmodels, Faker
- **Testing**: Vitest, Pytest, DuckDB SQL validation

---

## Local Setup & Commands

### 1. Frontend
```bash
npm install
npm run dev        # Start local dev server
npm run lint       # TypeScript typecheck
npm run test       # Run Vitest financial & scenario unit tests
npm run build      # Production build to dist/
npm run preview    # Preview production build
```

### 2. Python Data & SQL Pipeline
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install pandas numpy duckdb openpyxl faker pytest statsmodels pyarrow

python scripts/generate_data.py --seed 42
python scripts/validate_data.py
python scripts/run_sql.py
python scripts/build_browser_data.py
python scripts/generate_excel.py
pytest tests/data/test_data_pipeline.py
```

---

## Deployment
Configured for static hosting on **Cloudflare Pages** (`npm run build` → `dist/`, with `public/_redirects` for SPA routing and `public/_headers` for security & cache headers). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Suggested GitHub Topics
`fpa` · `financial-analysis` · `budgeting` · `forecasting` · `financial-modeling` · `variance-analysis` · `commercial-finance` · `data-analytics` · `python` · `sql` · `react` · `typescript` · `financial-dashboard` · `management-reporting` · `scenario-analysis`

## Author
**Anjali Kumari** — Commercial Finance Analyst · CMA USA Candidate  
Portfolio: https://akbio.anjali-kumari-282k.workers.dev/

## License
MIT License
