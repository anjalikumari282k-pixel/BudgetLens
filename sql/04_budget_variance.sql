-- 04_budget_variance.sql
-- Business Question: Which department-account combinations have material YTD 2026 budget variances?
-- Input Tables: fact_financials, dim_account, dim_department
-- Methodology: Compares 9M YTD 2026 Actuals (2026-01 to 2026-09) against equivalent 9M YTD 2026 Budget, classifying favourability and materiality.

WITH act_ytd AS (
    SELECT department_id, account_id, SUM(amount_inr) AS actual_inr
    FROM fact_financials
    WHERE scenario_id = 'ACT' AND period BETWEEN '2026-01' AND '2026-09'
    GROUP BY 1, 2
),
bud_ytd AS (
    SELECT department_id, account_id, SUM(amount_inr) AS budget_inr
    FROM fact_financials
    WHERE scenario_id = 'BUD' AND period BETWEEN '2026-01' AND '2026-09'
    GROUP BY 1, 2
)
SELECT
    d.department_name,
    a.account_code,
    a.account_name,
    a.favourable_direction,
    ROUND(COALESCE(b.budget_inr, 0), 2) AS budget_inr,
    ROUND(COALESCE(act.actual_inr, 0), 2) AS actual_inr,
    ROUND(COALESCE(act.actual_inr, 0) - COALESCE(b.budget_inr, 0), 2) AS variance_inr,
    CASE
        WHEN COALESCE(b.budget_inr, 0) = 0 THEN NULL
        ELSE ROUND((COALESCE(act.actual_inr, 0) - b.budget_inr) / ABS(b.budget_inr) * 100.0, 2)
    END AS variance_pct,
    CASE
        WHEN a.favourable_direction = 'Higher' AND COALESCE(act.actual_inr, 0) >= COALESCE(b.budget_inr, 0) THEN 'Favourable'
        WHEN a.favourable_direction = 'Lower' AND COALESCE(act.actual_inr, 0) <= COALESCE(b.budget_inr, 0) THEN 'Favourable'
        ELSE 'Unfavourable'
    END AS favourability
FROM bud_ytd b
FULL OUTER JOIN act_ytd act ON b.department_id = act.department_id AND b.account_id = act.account_id
JOIN dim_department d ON COALESCE(b.department_id, act.department_id) = d.department_id
JOIN dim_account a ON COALESCE(b.account_id, act.account_id) = a.account_id
ORDER BY ABS(COALESCE(act.actual_inr, 0) - COALESCE(b.budget_inr, 0)) DESC;
