-- 09_management_insights.sql
-- Business Question: Rank monthly YoY revenue momentum and identify outlier OPEX spikes using LAG and rolling 3-month averages.
-- Input Tables: fact_financials, dim_account
-- Methodology: Computes monthly Net Revenue and OPEX, prior-month values via LAG, and 3-month rolling averages.

WITH monthly_net AS (
    SELECT
        f.period,
        SUM(CASE WHEN a.account_id = 'ACC-4010' THEN f.amount_inr ELSE 0 END) -
        SUM(CASE WHEN a.account_type = 'Contra-Revenue' THEN f.amount_inr ELSE 0 END) AS net_revenue_inr,
        SUM(CASE WHEN a.account_type = 'OPEX' THEN f.amount_inr ELSE 0 END) AS opex_inr
    FROM fact_financials f
    JOIN dim_account a ON f.account_id = a.account_id
    WHERE f.scenario_id = 'ACT' AND f.period BETWEEN '2025-01' AND '2026-09'
    GROUP BY 1
)
SELECT
    period,
    ROUND(net_revenue_inr, 2) AS net_revenue_inr,
    ROUND(LAG(net_revenue_inr) OVER (ORDER BY period), 2) AS prev_month_rev_inr,
    ROUND(AVG(net_revenue_inr) OVER (ORDER BY period ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS rolling_3m_rev_inr,
    ROUND(opex_inr, 2) AS opex_inr,
    ROUND(AVG(opex_inr) OVER (ORDER BY period ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS rolling_3m_opex_inr
FROM monthly_net
ORDER BY period;
