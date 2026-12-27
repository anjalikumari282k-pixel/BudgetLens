-- 03_financial_statements.sql
-- Business Question: Generate the consolidated monthly Management P&L by period and scenario, with YTD running totals.
-- Input Tables: fact_financials, dim_account
-- Methodology: Joins fact_financials to dim_account and applies reporting_sign for P&L subtotals; uses window SUM OVER for YTD.

WITH line_items AS (
    SELECT
        f.period,
        SUBSTR(f.period, 1, 4) AS fiscal_year,
        f.scenario_id,
        a.account_code,
        a.account_name,
        a.account_type,
        a.pnl_category,
        SUM(f.amount_inr) AS amount_inr,
        SUM(f.amount_inr * a.reporting_sign) AS signed_inr
    FROM fact_financials f
    JOIN dim_account a ON f.account_id = a.account_id
    GROUP BY 1, 2, 3, 4, 5, 6, 7
)
SELECT
    period,
    fiscal_year,
    scenario_id,
    account_code,
    account_name,
    pnl_category,
    ROUND(amount_inr, 2) AS amount_inr,
    ROUND(SUM(amount_inr) OVER (
        PARTITION BY fiscal_year, scenario_id, account_code
        ORDER BY period
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ), 2) AS ytd_amount_inr
FROM line_items
ORDER BY scenario_id, period, account_code;
