-- 08_forecast_accuracy.sql
-- Business Question: Evaluate historical forecast snapshots (LE-2026-03, LE-2026-06) against closed 2026 actuals using MAE, RMSE, WAPE, and Bias.
-- Input Tables: fact_forecast, fact_financials
-- Methodology: Joins historical forecast snapshots to actuals on matching target_period, market_id, account_id, department_id.

WITH act AS (
    SELECT period, market_id, account_id, department_id, SUM(amount_inr) AS actual_inr
    FROM fact_financials
    WHERE scenario_id = 'ACT' AND period BETWEEN '2026-04' AND '2026-09'
    GROUP BY 1, 2, 3, 4
),
fcst AS (
    SELECT forecast_version, forecast_creation_date, target_period, market_id, account_id, department_id, SUM(forecast_amount) AS forecast_inr
    FROM fact_forecast
    WHERE forecast_version IN ('LE-2026-03', 'LE-2026-06')
    GROUP BY 1, 2, 3, 4, 5, 6
)
SELECT
    f.forecast_version,
    f.forecast_creation_date,
    COUNT(*) AS observations,
    ROUND(AVG(ABS(a.actual_inr - f.forecast_inr)), 2) AS mae_inr,
    ROUND(SQRT(AVG(POWER(a.actual_inr - f.forecast_inr, 2))), 2) AS rmse_inr,
    ROUND(SUM(ABS(a.actual_inr - f.forecast_inr)) / NULLIF(SUM(ABS(a.actual_inr)), 0) * 100.0, 2) AS wape_pct,
    ROUND(SUM(f.forecast_inr - a.actual_inr) / NULLIF(SUM(ABS(a.actual_inr)), 0) * 100.0, 2) AS forecast_bias_pct
FROM fcst f
JOIN act a
  ON f.target_period = a.period
 AND f.market_id = a.market_id
 AND f.account_id = a.account_id
 AND f.department_id = a.department_id
GROUP BY 1, 2
ORDER BY f.forecast_creation_date;
