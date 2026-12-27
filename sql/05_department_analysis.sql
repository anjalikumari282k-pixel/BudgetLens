-- 05_department_analysis.sql
-- Business Question: Rank departments by YTD 2026 OPEX utilization and cost per employee.
-- Input Tables: fact_financials, fact_headcount, dim_department, dim_account
-- Methodology: Aggregates OPEX (excluding COGS/D&A) and joins average headcount to compute cost per employee and DENSE_RANK utilization.

WITH dept_opex AS (
    SELECT
        f.department_id,
        SUM(CASE WHEN f.scenario_id = 'ACT' THEN f.amount_inr ELSE 0 END) AS actual_opex_inr,
        SUM(CASE WHEN f.scenario_id = 'BUD' THEN f.amount_inr ELSE 0 END) AS budget_opex_inr
    FROM fact_financials f
    JOIN dim_account a ON f.account_id = a.account_id
    WHERE f.period BETWEEN '2026-01' AND '2026-09'
      AND a.account_type = 'OPEX'
    GROUP BY 1
),
dept_hc AS (
    SELECT
        department_id,
        AVG(average_headcount) AS avg_headcount
    FROM fact_headcount
    WHERE scenario_id = 'ACT' AND period BETWEEN '2026-01' AND '2026-09'
    GROUP BY 1
)
SELECT
    d.department_name,
    ROUND(o.budget_opex_inr, 2) AS budget_opex_inr,
    ROUND(o.actual_opex_inr, 2) AS actual_opex_inr,
    ROUND(o.actual_opex_inr / NULLIF(o.budget_opex_inr, 0) * 100.0, 2) AS utilization_pct,
    ROUND(h.avg_headcount, 1) AS avg_headcount,
    ROUND(o.actual_opex_inr / NULLIF(h.avg_headcount, 0), 2) AS opex_per_employee_inr,
    DENSE_RANK() OVER (ORDER BY o.actual_opex_inr / NULLIF(o.budget_opex_inr, 0) DESC) AS utilization_rank
FROM dept_opex o
JOIN dim_department d ON o.department_id = d.department_id
LEFT JOIN dept_hc h ON o.department_id = h.department_id
ORDER BY utilization_pct DESC;
