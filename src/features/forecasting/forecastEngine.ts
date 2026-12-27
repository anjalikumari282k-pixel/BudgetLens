export type ForecastMethod =
  | 'run_rate'
  | 'ma3'
  | 'ma6'
  | 'seasonal_naive'
  | 'seasonal_trend'
  | 'exp_smoothing'
  | 'driver_based';

export interface BacktestMetrics {
  method: ForecastMethod;
  label: string;
  mae: number;
  rmse: number;
  wape: number; // percentage 0..100
  accuracy: number; // 1 - WAPE (not silently capped at 0)
  biasPct: number;
  rationale: string;
}

export function forecastNextMonths(
  history: number[], // chronological monthly actuals up to cut-off
  horizonMonths: number,
  method: ForecastMethod,
  driverGrowthMult = 1.0
): number[] {
  const n = history.length;
  if (n === 0) return Array(horizonMonths).fill(0);

  const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / Math.max(1, arr.length);
  const out: number[] = [];

  if (method === 'run_rate') {
    const base = avg(history.slice(-6));
    return Array(horizonMonths).fill(base);
  }

  if (method === 'ma3') {
    const buf = [...history];
    for (let i = 0; i < horizonMonths; i++) {
      const next = avg(buf.slice(-3));
      out.push(next);
      buf.push(next);
    }
    return out;
  }

  if (method === 'ma6') {
    const buf = [...history];
    for (let i = 0; i < horizonMonths; i++) {
      const next = avg(buf.slice(-6));
      out.push(next);
      buf.push(next);
    }
    return out;
  }

  if (method === 'seasonal_naive') {
    for (let i = 0; i < horizonMonths; i++) {
      const idx = n - 12 + (i % 12);
      out.push(idx >= 0 ? history[idx] : history[n - 1]);
    }
    return out;
  }

  if (method === 'seasonal_trend') {
    const recent6 = avg(history.slice(-6));
    const prior6 = n >= 18 ? avg(history.slice(-18, -12)) : recent6;
    const growth = prior6 > 0 ? recent6 / prior6 : 1;
    for (let i = 0; i < horizonMonths; i++) {
      const idx = n - 12 + (i % 12);
      const base = idx >= 0 ? history[idx] : history[n - 1];
      out.push(base * growth);
    }
    return out;
  }

  if (method === 'exp_smoothing') {
    // Simple Holt-style level + damped trend + seasonal index from prior 12m
    const alpha = 0.35;
    const beta = 0.15;
    let level = history[0];
    let trend = n > 1 ? history[1] - history[0] : 0;
    for (let i = 1; i < n; i++) {
      const prevLevel = level;
      level = alpha * history[i] + (1 - alpha) * (level + trend);
      trend = beta * (level - prevLevel) + (1 - beta) * trend;
    }
    const last12Avg = avg(history.slice(-12));
    for (let i = 0; i < horizonMonths; i++) {
      const idx = n - 12 + (i % 12);
      const seasIdx = idx >= 0 && last12Avg > 0 ? history[idx] / last12Avg : 1;
      out.push(Math.max(0, (level + (i + 1) * trend * 0.6) * seasIdx));
    }
    return out;
  }

  // driver_based: prior year seasonal base * YTD growth * user driver multiplier
  const recent6 = avg(history.slice(-6));
  const prior6 = n >= 18 ? avg(history.slice(-18, -12)) : recent6;
  const baseGrowth = prior6 > 0 ? recent6 / prior6 : 1;
  for (let i = 0; i < horizonMonths; i++) {
    const idx = n - 12 + (i % 12);
    const base = idx >= 0 ? history[idx] : history[n - 1];
    out.push(base * baseGrowth * driverGrowthMult);
  }
  return out;
}

/**
 * Rolling-origin backtesting across the last `testMonths` of closed actuals.
 * Strictly causal: each step trains only on history[0 .. t-1] to predict history[t].
 */
export function runRollingBacktest(
  closedHistory: number[],
  testMonths = 9
): BacktestMetrics[] {
  const methods: { method: ForecastMethod; label: string; rationale: string }[] = [
    { method: 'run_rate', label: 'Historical Run Rate (6M)', rationale: 'Simple baseline; ignores festive seasonality.' },
    { method: 'ma3', label: '3-Month Moving Average', rationale: 'Responsive to recent shifts; lags seasonal peaks.' },
    { method: 'ma6', label: '6-Month Moving Average', rationale: 'Smooths noise; under-reacts to Q4/Ramadan surges.' },
    { method: 'seasonal_naive', label: 'Seasonal Naive (PY)', rationale: 'Captures calendar seasonality; misses YoY growth.' },
    { method: 'seasonal_trend', label: 'Seasonal + YoY Trend', rationale: 'Combines PY seasonality with trailing YoY momentum.' },
    { method: 'exp_smoothing', label: 'Exponential Smoothing (Holt)', rationale: 'Adaptive level & trend with seasonal index.' },
    { method: 'driver_based', label: 'Driver-Based FP&A', rationale: 'Links volume, pricing, and inflation drivers to seasonal base.' },
  ];

  const startIdx = Math.max(13, closedHistory.length - testMonths);
  const actualSlice = closedHistory.slice(startIdx);

  return methods.map(({ method, label, rationale }) => {
    const preds: number[] = [];
    for (let t = startIdx; t < closedHistory.length; t++) {
      const train = closedHistory.slice(0, t);
      const [pred] = forecastNextMonths(train, 1, method, 1.0);
      preds.push(pred);
    }

    const absErrors = actualSlice.map((a, i) => Math.abs(a - preds[i]));
    const sqErrors = actualSlice.map((a, i) => (a - preds[i]) ** 2);
    const signedErrors = actualSlice.map((a, i) => preds[i] - a);

    const sumAbsAct = actualSlice.reduce((s, a) => s + Math.abs(a), 0) || 1;
    const mae = absErrors.reduce((s, e) => s + e, 0) / Math.max(1, absErrors.length);
    const rmse = Math.sqrt(sqErrors.reduce((s, e) => s + e, 0) / Math.max(1, sqErrors.length));
    const wape = (absErrors.reduce((s, e) => s + e, 0) / sumAbsAct) * 100;
    const biasPct = (signedErrors.reduce((s, e) => s + e, 0) / sumAbsAct) * 100;

    return {
      method,
      label,
      mae,
      rmse,
      wape,
      accuracy: 100 - wape,
      biasPct,
      rationale,
    };
  }).sort((a, b) => a.wape - b.wape);
}
