-- 10_fx_analysis.sql
-- Business Question: Decompose YTD 2026 Net Revenue variance by Market into Operational Variance (at Budget FX) and FX Translation Variance.
-- Input Tables: fact_financials, fact_fx_rates, dim_market, dim_account
-- Methodology: Constant-currency consolidation multiplies local actuals by budget FX rate; FX impact = Reported Actual INR - Constant Currency INR.

WITH act_local AS (
    SELECT
        f.market_id,
        f.period,
        SUM(f.amount_local * a.reporting_sign) AS net_rev_local,
        SUM(f.amount_inr * a.reporting_sign) AS net_rev_reported_inr
    FROM fact_financials f
    JOIN dim_account a ON f.account_id = a.account_id
    WHERE f.scenario_id = 'ACT'
      AND f.period BETWEEN '2026-01' AND '2026-09'
      AND a.account_type IN ('Revenue', 'Contra-Revenue')
    GROUP BY 1, 2
),
bud_inr AS (
    SELECT
        f.market_id,
        f.period,
        SUM(f.amount_inr * a.reporting_sign) AS net_rev_budget_inr
    FROM fact_financials f
    JOIN dim_account a ON f.account_id = a.account_id
    WHERE f.scenario_id = 'BUD'
      AND f.period BETWEEN '2026-01' AND '2026-09'
      AND a.account_type IN ('Revenue', 'Contra-Revenue')
    GROUP BY 1, 2
)
SELECT
    m.market_name,
    m.local_currency,
    ROUND(SUM(b.net_rev_budget_inr), 2) AS budget_inr,
    ROUND(SUM(a.net_rev_local * fx.budget_rate), 2) AS constant_currency_inr,
    ROUND(SUM(a.net_rev_reported_inr), 2) AS reported_actual_inr,
    ROUND(SUM(a.net_rev_local * fx.budget_rate) - SUM(b.net_rev_budget_inr), 2) AS operational_variance_inr,
    ROUND(SUM(a.net_rev_reported_inr) - SUM(a.net_rev_local * fx.budget_rate), 2) AS fx_variance_inr
FROM act_local a
JOIN bud_inr b ON a.market_id = b.market_id AND a.period = b.period
JOIN dim_market m ON a.market_id = m.market_id
JOIN fact_fx_rates fx ON a.period = fx.period AND m.local_currency = fx.source_currency
GROUP BY 1, 2
ORDER BY reported_actual_inr DESC;
