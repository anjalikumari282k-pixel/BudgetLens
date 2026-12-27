import React, { useMemo, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { aggregatePnl } from '../../features/financial-engine/pnl';
import {
  ForecastMethod,
  forecastNextMonths,
  runRollingBacktest,
} from '../../features/forecasting/forecastEngine';
import { KpiCard } from '../../components/kpis/KpiCard';
import { EChartBox } from '../../components/charts/EChartBox';
import { computeLatestEstimate, computeRequiredRunRate } from '../../features/financial-engine/variance';
import { formatMoney, formatPercent } from '../../utils/formatters';
import { exportToExcel } from '../../utils/export';

export const ForecastingPage: React.FC = () => {
  const { financials, forecasts } = useAppStore();
  const { displayFxRate, currency, displayUnit, marketId } = useFilteredFinancials();

  const [method, setMethod] = useState<ForecastMethod>('driver_based');
  const [volDriverPct, setVolDriverPct] = useState(0);
  const [priceDriverPct, setPriceDriverPct] = useState(0);
  const [cogsInflPct, setCogsInflPct] = useState(0);

  // Closed monthly actuals 2023-01 to 2026-09 (45 months)
  const closedPeriods = useMemo(() => {
    const out: string[] = [];
    for (let y = 2023; y <= 2026; y++) {
      const maxM = y === 2026 ? 9 : 12;
      for (let m = 1; m <= maxM; m++) {
        out.push(`${y}-${String(m).padStart(2, '0')}`);
      }
    }
    return out;
  }, []);

  const closedHistory = useMemo(() => {
    return closedPeriods.map((p) => {
      const pnl = aggregatePnl(financials, new Set([p]), ['ACT'], marketId, 'ALL', false);
      return { period: p, pnl };
    });
  }, [financials, closedPeriods, marketId]);

  const revHistory = useMemo(() => closedHistory.map((h) => h.pnl.netRevenue), [closedHistory]);
  const ebitdaHistory = useMemo(() => closedHistory.map((h) => h.pnl.ebitda), [closedHistory]);

  const driverMult = (1 + volDriverPct / 100) * (1 + priceDriverPct / 100);
  const revQ4Preds = useMemo(
    () => forecastNextMonths(revHistory, 3, method, driverMult),
    [revHistory, method, driverMult]
  );

  const ebitdaQ4Preds = useMemo(() => {
    const baseEbitda = forecastNextMonths(ebitdaHistory, 3, method, driverMult);
    // Apply COGS inflation drag on remaining 3 months
    const avgRev = revQ4Preds.reduce((s, v) => s + v, 0) / 3;
    const cogsDrag = avgRev * 0.52 * (cogsInflPct / 100);
    return baseEbitda.map((v) => v - cogsDrag);
  }, [ebitdaHistory, method, driverMult, revQ4Preds, cogsInflPct]);

  const backtestResults = useMemo(() => runRollingBacktest(revHistory, 9), [revHistory]);

  // 2026 Actual YTD (Jan-Sep) + Budget FY26
  const ytd26 = useMemo(() => {
    const pSet = new Set(Array.from({ length: 9 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`));
    return aggregatePnl(financials, pSet, ['ACT'], marketId, 'ALL', false);
  }, [financials, marketId]);

  const fy26Budget = useMemo(() => {
    const pSet = new Set(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`));
    return aggregatePnl(financials, pSet, ['BUD'], marketId, 'ALL', false);
  }, [financials, marketId]);

  const remRevSum = revQ4Preds.reduce((s, v) => s + v, 0);
  const remEbitdaSum = ebitdaQ4Preds.reduce((s, v) => s + v, 0);
  const revLe = computeLatestEstimate(ytd26.netRevenue, remRevSum, fy26Budget.netRevenue);
  const ebitdaLe = computeLatestEstimate(ytd26.ebitda, remEbitdaSum, fy26Budget.ebitda);
  const runRate = computeRequiredRunRate(fy26Budget.netRevenue, ytd26.netRevenue, 3);
  const leEbitdaMargin = revLe.latestEstimate > 0 ? (ebitdaLe.latestEstimate / revLe.latestEstimate) * 100 : null;

  // Snapshot accuracy from fact_forecast
  const snapshotStats = useMemo(() => {
    const byVer = new Map<string, { cdate: string; method: string; total: number }>();
    for (const f of forecasts) {
      if (marketId !== 'ALL' && f.market_id !== marketId) continue;
      const cur = byVer.get(f.forecast_version) ?? { cdate: f.forecast_creation_date, method: f.forecast_method, total: 0 };
      if (f.account_id === 'ACC-4010') cur.total += f.forecast_amount;
      byVer.set(f.forecast_version, cur);
    }
    return Array.from(byVer.entries()).map(([ver, v]) => ({ version: ver, ...v }));
  }, [forecasts, marketId]);

  const scaleDiv = displayUnit === 'crores' ? 1e7 : displayUnit === 'lakhs' ? 1e5 : displayUnit === 'millions' ? 1e6 : 1;
  const fxDiv = currency === 'INR' ? 1 : displayFxRate;
  const toVal = (inr: number) => Number(((inr / fxDiv) / scaleDiv).toFixed(2));

  const fy26Months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
  const act26Series = fy26Months.map((p, idx) => {
    if (idx < 9) return toVal(closedHistory[closedHistory.length - 9 + idx].pnl.netRevenue);
    return null;
  });
  const fcst26Series = fy26Months.map((_, idx) => {
    if (idx === 8) return toVal(closedHistory[closedHistory.length - 1].pnl.netRevenue);
    if (idx >= 9) return toVal(revQ4Preds[idx - 9]);
    return null;
  });
  const bud26Series = fy26Months.map((p) => {
    const b = aggregatePnl(financials, new Set([p]), ['BUD'], marketId, 'ALL', false);
    return toVal(b.netRevenue);
  });

  const handleExportForecast = () => {
    const rows = fy26Months.map((p, idx) => ({
      Period: p,
      Type: idx < 9 ? 'Closed Actual' : `Forecast (${method})`,
      Net_Revenue_INR: idx < 9 ? closedHistory[closedHistory.length - 9 + idx].pnl.netRevenue : revQ4Preds[idx - 9],
      Budget_Net_Revenue_INR: aggregatePnl(financials, new Set([p]), ['BUD'], marketId, 'ALL', false).netRevenue,
    }));
    exportToExcel('BudgetLens_Rolling_Forecast.xlsx', [
      { name: 'FY26_Rolling_Forecast', rows },
      { name: 'Backtest_Metrics', rows: backtestResults as unknown as Record<string, unknown>[] },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Rolling Forecast &amp; Backtesting Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            9M Closed Actuals (Jan–Sep 2026) + 3M Statistical / Driver-Based Forecast (Oct–Dec 2026)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as ForecastMethod)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-semibold"
          >
            <option value="driver_based">Driver-Based FP&amp;A Forecast</option>
            <option value="exp_smoothing">Exponential Smoothing (Holt)</option>
            <option value="seasonal_trend">Seasonal + YoY Trend</option>
            <option value="seasonal_naive">Seasonal Naive (Prior Year)</option>
            <option value="ma3">3-Month Moving Average</option>
            <option value="ma6">6-Month Moving Average</option>
            <option value="run_rate">Historical Run Rate (6M)</option>
          </select>
          <button
            type="button"
            onClick={handleExportForecast}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Workbook
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Actual YTD Revenue"
          value={formatMoney(ytd26.netRevenue, currency, displayUnit, displayFxRate)}
          comparisonLabel="Closed"
          comparisonValue="Jan–Sep 2026"
          varianceText="9 Months"
          favourability="Neutral"
          tooltip="Immutable closed actual net revenue."
        />
        <KpiCard
          label="Remaining Q4 Forecast"
          value={formatMoney(remRevSum, currency, displayUnit, displayFxRate)}
          comparisonLabel="Method"
          comparisonValue={method.replace('_', ' ')}
          varianceText="Oct–Dec 2026"
          favourability="Neutral"
          tooltip="Projected Q4 2026 net revenue using selected model."
        />
        <KpiCard
          label="FY26 Latest Estimate"
          value={formatMoney(revLe.latestEstimate, currency, displayUnit, displayFxRate)}
          comparisonLabel="FY26 Budget"
          comparisonValue={formatMoney(fy26Budget.netRevenue, currency, displayUnit, displayFxRate)}
          varianceText={formatMoney(revLe.outlookVariance, currency, displayUnit, displayFxRate)}
          favourability={revLe.outlookVariance >= 0 ? 'Favourable' : 'Unfavourable'}
          tooltip="Closed Actual YTD + Remaining Forecast."
        />
        <KpiCard
          label="Forecasted EBITDA"
          value={formatMoney(ebitdaLe.latestEstimate, currency, displayUnit, displayFxRate)}
          comparisonLabel="FY26 Budget"
          comparisonValue={formatMoney(fy26Budget.ebitda, currency, displayUnit, displayFxRate)}
          varianceText={formatMoney(ebitdaLe.outlookVariance, currency, displayUnit, displayFxRate)}
          favourability={ebitdaLe.outlookVariance >= 0 ? 'Favourable' : 'Unfavourable'}
          tooltip="Full-year Latest Estimate EBITDA."
        />
        <KpiCard
          label="Forecast EBITDA Margin"
          value={formatPercent(leEbitdaMargin, 1)}
          comparisonLabel="Budget Margin"
          comparisonValue={formatPercent(fy26Budget.ebitdaMarginPct, 1)}
          varianceText="FY26 LE"
          favourability={(leEbitdaMargin ?? 0) >= (fy26Budget.ebitdaMarginPct ?? 0) ? 'Favourable' : 'Unfavourable'}
          tooltip="Latest Estimate EBITDA / Latest Estimate Revenue."
        />
        <KpiCard
          label="Req. Monthly Run Rate"
          value={formatMoney(runRate.requiredMonthlyRunRate, currency, displayUnit, displayFxRate)}
          comparisonLabel="Q4 Avg Fcst"
          comparisonValue={formatMoney(remRevSum / 3, currency, displayUnit, displayFxRate)}
          varianceText="To hit FY Budget"
          favourability={(remRevSum / 3) >= (runRate.requiredMonthlyRunRate ?? 0) ? 'Favourable' : 'Unfavourable'}
          tooltip="Required remaining revenue divided by 3 remaining months."
        />
      </div>

      {/* Driver-Based Controls */}
      {method === 'driver_based' && (
        <div className="rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/30 p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Q4 Volume Growth Adjustment</span>
              <span className="tabular-nums">{volDriverPct > 0 ? `+${volDriverPct}%` : `${volDriverPct}%`}</span>
            </div>
            <input type="range" min={-15} max={15} step={0.5} value={volDriverPct} onChange={(e) => setVolDriverPct(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Q4 Selling Price Change</span>
              <span className="tabular-nums">{priceDriverPct > 0 ? `+${priceDriverPct}%` : `${priceDriverPct}%`}</span>
            </div>
            <input type="range" min={-10} max={10} step={0.5} value={priceDriverPct} onChange={(e) => setPriceDriverPct(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Q4 Raw Material COGS Inflation</span>
              <span className="tabular-nums">{cogsInflPct > 0 ? `+${cogsInflPct}%` : `${cogsInflPct}%`}</span>
            </div>
            <input type="range" min={-5} max={15} step={0.5} value={cogsInflPct} onChange={(e) => setCogsInflPct(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      )}

      {/* Trend Chart */}
      <EChartBox
        title="FY 2026 Actual + Rolling Forecast vs Approved Budget"
        subtitle="Solid blue = Closed Actuals (Jan–Sep) · Purple dashed = Forecast (Oct–Dec) · Grey dashed = Approved Budget"
        height={320}
        option={{
          tooltip: { trigger: 'axis' },
          legend: { bottom: 0 },
          grid: { top: 24, left: 52, right: 16, bottom: 40 },
          xAxis: { type: 'category', data: fy26Months },
          yAxis: { type: 'value', name: displayUnit.toUpperCase() },
          series: [
            { name: 'Closed Actuals', type: 'line', data: act26Series, itemStyle: { color: '#2563EB' }, lineStyle: { width: 3 } },
            { name: 'Forecast (LE)', type: 'line', data: fcst26Series, itemStyle: { color: '#7C3AED' }, lineStyle: { type: 'dashed', width: 3 } },
            { name: 'Approved Budget', type: 'line', data: bud26Series, itemStyle: { color: '#64748B' }, lineStyle: { type: 'dashed', width: 1.5 }, symbol: 'none' },
          ],
        }}
      />

      {/* Rolling-Origin Backtest Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm overflow-x-auto">
        <div className="mb-3">
          <h3 className="text-sm font-semibold">Rolling-Origin Forecast Backtesting (Causal 9M 2026 Evaluation)</h3>
          <p className="text-xs text-slate-500">
            Strictly out-of-sample: each period is predicted using only prior closed actuals (no future leakage). Forecast Accuracy = 1 - WAPE.
          </p>
        </div>
        <table className="w-full text-xs text-right border-collapse tabular-nums">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="px-3 py-2 text-left font-semibold">Forecasting Method</th>
              <th className="px-3 py-2 font-semibold">MAE</th>
              <th className="px-3 py-2 font-semibold">RMSE</th>
              <th className="px-3 py-2 font-semibold">WAPE %</th>
              <th className="px-3 py-2 font-semibold">Accuracy (1 - WAPE)</th>
              <th className="px-3 py-2 font-semibold">Forecast Bias %</th>
              <th className="px-3 py-2 text-left font-semibold">Model Selection Rationale</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {backtestResults.map((b, i) => (
              <tr
                key={b.method}
                onClick={() => setMethod(b.method)}
                className={`cursor-pointer hover:bg-blue-50/40 dark:hover:bg-slate-800/50 ${
                  method === b.method ? 'bg-blue-50/60 dark:bg-blue-950/30 font-semibold' : ''
                }`}
              >
                <td className="px-3 py-2 text-left">
                  {i === 0 && <span className="mr-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">Best WAPE</span>}
                  {b.label}
                </td>
                <td className="px-3 py-2">{formatMoney(b.mae, currency, displayUnit, displayFxRate)}</td>
                <td className="px-3 py-2">{formatMoney(b.rmse, currency, displayUnit, displayFxRate)}</td>
                <td className="px-3 py-2">{b.wape.toFixed(2)}%</td>
                <td className="px-3 py-2 text-emerald-600">{b.accuracy.toFixed(2)}%</td>
                <td className="px-3 py-2">{b.biasPct > 0 ? `+${b.biasPct.toFixed(2)}%` : `${b.biasPct.toFixed(2)}%`}</td>
                <td className="px-3 py-2 text-left text-slate-500 font-normal">{b.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {snapshotStats.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 flex flex-wrap gap-4">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Historical Forecast Snapshots:</span>
            {snapshotStats.map((s) => (
              <span key={s.version}>
                {s.version} ({s.cdate}, {s.method})
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
