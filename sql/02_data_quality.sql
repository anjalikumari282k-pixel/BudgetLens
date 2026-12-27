-- 02_data_quality.sql
-- Business Question: Verify star schema integrity (no duplicate PKs, no orphan FKs, positive FX rates, cut-off compliance).
-- Input Tables: dim_*, fact_*
-- Output: One row per quality check with issue_count (expected 0 for all checks).

SELECT 'dup_tx_id' AS check_name, COUNT(*) - COUNT(DISTINCT transaction_id) AS issue_count FROM fact_sales
UNION ALL
SELECT 'dup_fin_id', COUNT(*) - COUNT(DISTINCT record_id) FROM fact_financials
UNION ALL
SELECT 'orphan_sales_market', COUNT(*) FROM fact_sales s LEFT JOIN dim_market m ON s.market_id = m.market_id WHERE m.market_id IS NULL
UNION ALL
SELECT 'orphan_sales_product', COUNT(*) FROM fact_sales s LEFT JOIN dim_product p ON s.product_id = p.product_id WHERE p.product_id IS NULL
UNION ALL
SELECT 'orphan_sales_customer', COUNT(*) FROM fact_sales s LEFT JOIN dim_customer c ON s.customer_id = c.customer_id WHERE c.customer_id IS NULL
UNION ALL
SELECT 'non_positive_fx', COUNT(*) FROM fact_fx_rates WHERE actual_average_rate <= 0 OR budget_rate <= 0 OR forecast_rate <= 0
UNION ALL
SELECT 'actuals_past_cutoff', COUNT(*) FROM fact_financials WHERE scenario_id = 'ACT' AND period > '2026-09';
