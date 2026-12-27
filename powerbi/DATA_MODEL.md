# Power BI Star Schema Data Model — BudgetLens

## Relationships (Single-Directional Many-to-One)
- `fact_financials[market_id]` -> `dim_market[market_id]`
- `fact_financials[department_id]` -> `dim_department[department_id]`
- `fact_financials[cost_center_id]` -> `dim_cost_center[cost_center_id]`
- `fact_financials[account_id]` -> `dim_account[account_id]`
- `fact_financials[scenario_id]` -> `dim_scenario[scenario_id]`
- `fact_sales[product_id]` -> `dim_product[product_id]`
- `fact_sales[customer_id]` -> `dim_customer[customer_id]`
- `fact_sales[date_id]` -> `dim_date[date_id]`
