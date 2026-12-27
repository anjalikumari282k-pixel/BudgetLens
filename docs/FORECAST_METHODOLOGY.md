# Forecast Methodology — BudgetLens

## 1. Supported Methods
1. **Historical Run Rate (6M)**: Trailing 6-month average.
2. **3-Month & 6-Month Moving Average**: Recursive short/medium-term smoothing.
3. **Seasonal Naive**: Corresponding month from the prior year.
4. **Seasonal + YoY Trend**: Prior-year month scaled by trailing 6-month YoY growth.
5. **Exponential Smoothing (Holt + Seasonal Index)**: Adaptive level and damped trend multiplied by trailing 12-month seasonal index.
6. **Driver-Based FP&A**: Applies user-adjustable Q4 volume, selling price, and raw material inflation drivers on top of the seasonal trend baseline.

## 2. Rolling-Origin Backtesting
All 7 models are evaluated out-of-sample over the last 9 closed months (`2026-01`..`2026-09`) using strictly prior data (`history[0..t-1]` -> `history[t]`), preventing data leakage. Metrics reported: `MAE`, `RMSE`, `WAPE`, `Accuracy (1 - WAPE)`, and `Forecast Bias %`.
