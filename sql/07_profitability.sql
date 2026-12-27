-- 07_profitability.sql
-- Business Question: How do Gross Margin and EBITDA Margin evolve YoY across product categories and markets?
-- Input Tables: fact_sales, dim_product, dim_market
-- Methodology: Computes YTD 2026 vs YTD 2025 Net Revenue, Gross Profit, and margin movement in basis points (bps).

WITH cat_perf AS (
    SELECT
        p.category,
        SUBSTR(s.period, 1, 4) AS yr,
        SUM(s.net_sales_inr) AS net_sales_inr,
        SUM(s.manufacturing_cost * s.exchange_rate) AS cogs_inr
    FROM fact_sales s
    JOIN dim_product p ON s.product_id = p.product_id
    WHERE s.scenario_id = 'ACT'
      AND SUBSTR(s.period, 6, 2) <= '09'
      AND SUBSTR(s.period, 1, 4) IN ('2025', '2026')
    GROUP BY 1, 2
),
pivoted AS (
    SELECT
        category,
        MAX(CASE WHEN yr = '2025' THEN net_sales_inr END) AS rev_2025,
        MAX(CASE WHEN yr = '2026' THEN net_sales_inr END) AS rev_2026,
        MAX(CASE WHEN yr = '2025' THEN (net_sales_inr - cogs_inr) / NULLIF(net_sales_inr, 0) END) AS gm_2025,
        MAX(CASE WHEN yr = '2026' THEN (net_sales_inr - cogs_inr) / NULLIF(net_sales_inr, 0) END) AS gm_2026
    FROM cat_perf
    GROUP BY 1
)
SELECT
    category,
    ROUND(rev_2025, 2) AS ytd_2025_rev_inr,
    ROUND(rev_2026, 2) AS ytd_2026_rev_inr,
    ROUND((rev_2026 - rev_2025) / NULLIF(rev_2025, 0) * 100.0, 2) AS rev_yoy_pct,
    ROUND(gm_2025 * 100.0, 2) AS gm_2025_pct,
    ROUND(gm_2026 * 100.0, 2) AS gm_2026_pct,
    ROUND((gm_2026 - gm_2025) * 10000.0, 1) AS gm_change_bps
FROM pivoted
ORDER BY rev_2026 DESC;
