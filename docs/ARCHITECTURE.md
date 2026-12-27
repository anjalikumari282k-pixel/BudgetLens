# Architecture Documentation — BudgetLens

## 1. System Overview
BudgetLens uses a **static-first Jamstack architecture**:
- **Build-Time Data Engineering (Python + DuckDB)**: Generates reproducible synthetic data (`--seed 42`), validates star-schema integrity, executes 10 analytical SQL queries, builds compact JSON extracts in `public/data/`, and compiles `public/downloads/BudgetLens_Financial_Model.xlsx`.
- **Runtime Application (React + TypeScript + Vite)**: Loads pre-aggregated JSON extracts into Zustand state and executes all interactive financial calculations (P&L aggregation, variance classification, FX conversion, PVM bridge, forecasting, scenario simulation, Goal Seek, and rule-based insights) in the browser.

## 2. Directory Structure
- `scripts/`: Python data generation, validation, SQL runner, browser extract builder, and Excel model generator.
- `sql/`: 10 documented DuckDB SQL scripts.
- `src/features/`: Independent TypeScript calculation modules (`financial-engine`, `forecasting`, `scenarios`, `commentary`).
- `src/pages/`: 9 lazy-loaded application pages.
- `tests/`: Vitest financial/scenario unit tests and Pytest data pipeline tests.
- `powerbi/`: Companion DAX measures, data model, Power Query, and report design docs.
