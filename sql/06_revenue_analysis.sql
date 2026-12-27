-- 06_revenue_analysis.sql
-- Business Question: What is the Gross-to-Net waterfall and customer concentration by market in YTD 2026?
-- Input Tables: fact_sales, dim_customer, dim_market
-- Methodology: Aggregates commercial sub-ledger to customer level and computes cumulative revenue share via window SUM OVER.

WITH cust_rev AS (
    SELECT
        m.market_name,
        c.customer_name,
        c.channel,
        SUM(s.gross_sales * s.exchange_rate) AS gross_sales_inr,
        SUM((s.sales_returns + s.standard_discount + s.promotional_discount + s.rebate_amount) * s.exchange_rate) AS deductions_inr,
        SUM(s.net_sales_inr) AS net_sales_inr,
        SUM(s.manufacturing_cost * s.exchange_rate) AS cogs_inr
    FROM fact_sales s
    JOIN dim_customer c ON s.customer_id = c.customer_id
    JOIN dim_market m ON s.market_id = m.market_id
    WHERE s.scenario_id = 'ACT' AND s.period BETWEEN '2026-01' AND '2026-09'
    GROUP BY 1, 2, 3
)
SELECT
    market_name,
    customer_name,
    channel,
    ROUND(gross_sales_inr, 2) AS gross_sales_inr,
    ROUND(deductions_inr, 2) AS deductions_inr,
    ROUND(net_sales_inr, 2) AS net_sales_inr,
    ROUND((net_sales_inr - cogs_inr) / NULLIF(net_sales_inr, 0) * 100.0, 2) AS gross_margin_pct,
    ROUND(net_sales_inr / SUM(net_sales_inr) OVER () * 100.0, 2) AS revenue_share_pct,
    ROW_NUMBER() OVER (ORDER BY net_sales_inr DESC) AS revenue_rank
FROM cust_rev
ORDER BY net_sales_inr DESC;
