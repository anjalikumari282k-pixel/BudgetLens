# Data Dictionary — BudgetLens Star Schema

## Dimension Tables

| Table | Primary Key | Grain | Key Columns |
|---|---|---|---|
| `dim_date` | `date_id` (YYYYMMDD) | 1 row per month-start / reporting date (2023-01 to 2027-12) | `calendar_date`, `month`, `month_name`, `quarter`, `fiscal_year`, `fiscal_period` (YYYY-MM), `is_closed_period`, `is_actual_period` |
| `dim_market` | `market_id` | 1 row per market | `market_name`, `region`, `country`, `local_currency`, `reporting_currency` (`INR`) |
| `dim_product` | `product_id` | 1 row per SKU (24 SKUs) | `product_name`, `brand`, `category`, `pack_size`, `standard_price`, `standard_cost`, `launch_date`, `product_status` |
| `dim_customer` | `customer_id` | 1 row per customer (32 customers) | `customer_name`, `market_id`, `channel`, `customer_segment`, `payment_terms`, `credit_limit` |
| `dim_department` | `department_id` | 1 row per department (12 departments) | `department_name`, `function`, `department_owner` |
| `dim_cost_center` | `cost_center_id` | 1 row per cost centre (24 cost centres) | `cost_center_name`, `department_id`, `market_id`, `responsible_manager` |
| `dim_account` | `account_id` | 1 row per P&L account | `account_code`, `account_name`, `account_type`, `account_group`, `pnl_category`, `normal_balance`, `reporting_sign`, `favourable_direction`, `fixed_or_variable`, `controllable_flag` |
| `dim_scenario` | `scenario_id` | 1 row per scenario | `scenario_name`, `scenario_type`, `version`, `creation_date`, `as_of_date`, `status` |

## Fact Tables

| Table | Primary Key | Grain | Sign & Currency Convention |
|---|---|---|---|
| `fact_sales` | `transaction_id` | Daily/weekly aggregated SKU × Customer × Channel × Period (~90,000+ rows) | Positive amounts for `gross_sales`, `standard_discount`, `promotional_discount`, `sales_returns`, `rebate_amount`, `manufacturing_cost`, `distribution_cost`. `net_sales = gross_sales - returns - discounts - rebates`. Stored in `local_currency` and `net_sales_inr`. |
| `fact_financials` | `record_id` | Period × Market × Cost Centre × Account × Scenario | Positive amounts for both Revenue and Expenses (classified via `dim_account.account_type` & `favourable_direction`). `amount_local` in `local_currency`, `amount_inr = amount_local * exchange_rate`. Authoritative source for Management P&L. |
| `fact_budget` | `budget_id` | Period × Cost Centre × Market × Account × Version | Approved budget in `budget_currency` (local) and INR at `budget_fx_rate`. |
| `fact_headcount` | (`period`, `department_id`, `market_id`, `scenario_id`) | Monthly headcount & payroll by Dept × Market | `opening_headcount`, `new_hires`, `exits`, `closing_headcount`, `average_headcount`, `average_salary`, `employee_benefits`, `payroll_cost`. |
| `fact_trade_spend` | `promotion_id` | Promotion × Customer × Product × Period | `planned_spend`, `actual_spend`, `committed_spend`, `approved_budget`, `accrued_amount`, `claim_amount`. |
| `fact_fx_rates` | (`period`, `source_currency`) | Monthly rate per currency to INR | `actual_average_rate`, `budget_rate`, `forecast_rate` (INR per 1 unit of `source_currency`). |
| `fact_forecast` | `forecast_id` | Version × Target Period × Market × Account × Dept | `forecast_amount`, `forecast_method`, `forecast_creation_date`. |
| `fact_capex` | `asset_id` | Capital asset | `acquisition_cost`, `residual_value`, `useful_life_months`, `monthly_depreciation`. |
| `fact_business_events` | `event_id` | Logged business event | `event_date`, `event_type`, `market_id`, `product_id`, `department_id`, `expected_financial_impact`. |

## Reconciliation Rule (No Double Counting)
- `fact_sales` is the granular commercial sub-ledger. Its monthly totals by Market × Period reconcile **1:1** to `fact_financials` Revenue, Sales Deductions, COGS, and Distribution lines.
- Departmental OPEX (`Selling`, `Marketing`, `Employee`, `Admin`, `IT`, `Other`, `D&A`) originates in `fact_financials` (reconciled to `fact_headcount` for Employee Expenses and `fact_capex` for D&A).
