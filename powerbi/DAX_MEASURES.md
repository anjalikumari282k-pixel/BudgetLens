# Power BI DAX Measures — BudgetLens

*(Note: A native `.pbix` file was not generated because Power BI Desktop is a Windows-only application and this environment is macOS. All CSV tables in `data/synthetic/` and these DAX measures are Power BI-ready.)*

```dax
Actual Revenue :=
CALCULATE(
    SUMX(fact_financials, fact_financials[amount_inr] * RELATED(dim_account[reporting_sign])),
    fact_financials[scenario_id] = "ACT",
    dim_account[account_type] IN {"Revenue", "Contra-Revenue"}
)

Budget Revenue :=
CALCULATE(
    SUMX(fact_financials, fact_financials[amount_inr] * RELATED(dim_account[reporting_sign])),
    fact_financials[scenario_id] = "BUD",
    dim_account[account_type] IN {"Revenue", "Contra-Revenue"}
)

Revenue Variance := [Actual Revenue] - [Budget Revenue]

Revenue Variance % := DIVIDE([Revenue Variance], ABS([Budget Revenue]))

Gross Profit :=
[Actual Revenue] - CALCULATE(
    SUM(fact_financials[amount_inr]),
    fact_financials[scenario_id] = "ACT",
    dim_account[account_id] = "ACC-5010"
)

Actual Expense :=
CALCULATE(
    SUM(fact_financials[amount_inr]),
    fact_financials[scenario_id] = "ACT",
    dim_account[account_type] = "OPEX"
)

Budget Utilization % :=
DIVIDE(
    [Actual Expense],
    CALCULATE(SUM(fact_financials[amount_inr]), fact_financials[scenario_id] = "BUD", dim_account[account_type] = "OPEX")
)

EBITDA := [Gross Profit] - [Actual Expense]

EBITDA Margin % := DIVIDE([EBITDA], [Actual Revenue])

YTD Revenue := TOTALYTD([Actual Revenue], dim_date[calendar_date])

Prior Year Revenue := CALCULATE([Actual Revenue], SAMEPERIODLASTYEAR(dim_date[calendar_date]))

Revenue Growth % := DIVIDE([Actual Revenue] - [Prior Year Revenue], ABS([Prior Year Revenue]))

Rolling 12 Month Revenue :=
CALCULATE([Actual Revenue], DATESINPERIOD(dim_date[calendar_date], MAX(dim_date[calendar_date]), -12, MONTH))

Latest Estimate Revenue :=
[Actual Revenue] + CALCULATE(
    SUMX(fact_financials, fact_financials[amount_inr] * RELATED(dim_account[reporting_sign])),
    fact_financials[scenario_id] = "FCST",
    dim_account[account_type] IN {"Revenue", "Contra-Revenue"}
)

Forecast Accuracy (1 - WAPE) :=
VAR AbsErr = SUMX(fact_forecast, ABS([Actual Revenue] - fact_forecast[forecast_amount]))
VAR AbsAct = SUMX(fact_forecast, ABS([Actual Revenue]))
RETURN 1 - DIVIDE(AbsErr, AbsAct)
```
