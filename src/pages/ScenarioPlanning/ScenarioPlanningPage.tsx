import React, { useMemo, useState } from 'react';
import { RotateCcw, Save, Trash2, Target, Download, FileSpreadsheet } from 'lucide-react';
import { exportToExcel } from '../../utils/export';
import {
  DEFAULT_SCENARIO_ASSUMPTIONS,
  ScenarioAssumptions,
  useAppStore,
} from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { aggregatePnl } from '../../features/financial-engine/pnl';
import {
  BUILTIN_SCENARIOS,
  simulateFullYearScenario,
  solveGoalSeek,
} from '../../features/scenarios/scenarioEngine';
import { EChartBox } from '../../components/charts/EChartBox';
import { formatMoney, formatPercent } from '../../utils/formatters';

export const ScenarioPlanningPage: React.FC = () => {
  const { financials, savedScenarios, saveScenario, deleteScenario } = useAppStore();
  const { displayFxRate, currency, displayUnit, marketId } = useFilteredFinancials();

  const [assumptions, setAssumptions] = useState<ScenarioAssumptions>(DEFAULT_SCENARIO_ASSUMPTIONS);
  const [scenarioName, setScenarioName] = useState('Custom Q4 Recovery');
  const [goalMetric, setGoalMetric] = useState<'ebitda' | 'netRevenue' | 'netIncome'>('ebitda');
  const [goalDriver, setGoalDriver] = useState<'volumeGrowthPct' | 'priceChangePct' | 'rawMaterialInflationPct' | 'marketingDeltaPct'>('priceChangePct');
  const [goalTargetCr, setGoalTargetCr] = useState<number>(220);

  const closedYtd = useMemo(() => {
    const pSet = new Set(Array.from({ length: 9 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`));
    return aggregatePnl(financials, pSet, ['ACT'], marketId, 'ALL', false);
  }, [financials, marketId]);

  const baseQ4 = useMemo(() => {
    const pSet = new Set(['2026-10', '2026-11', '2026-12']);
    return aggregatePnl(financials, pSet, ['FCST'], marketId, 'ALL', false);
  }, [financials, marketId]);

  const fyBudget = useMemo(() => {
    const pSet = new Set(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`));
    return aggregatePnl(financials, pSet, ['BUD'], marketId, 'ALL', false);
  }, [financials, marketId]);

  const baseCase = useMemo(() => simulateFullYearScenario(closedYtd, baseQ4, BUILTIN_SCENARIOS.Base), [closedYtd, baseQ4]);
  const upsideCase = useMemo(() => simulateFullYearScenario(closedYtd, baseQ4, BUILTIN_SCENARIOS.Upside), [closedYtd, baseQ4]);
  const downsideCase = useMemo(() => simulateFullYearScenario(closedYtd, baseQ4, BUILTIN_SCENARIOS.Downside), [closedYtd, baseQ4]);
  const customCase = useMemo(() => simulateFullYearScenario(closedYtd, baseQ4, assumptions), [closedYtd, baseQ4, assumptions]);

  // Tornado sensitivity (+/- 5% on key drivers)
  const tornadoData = useMemo(() => {
    const drivers: { label: string; key: keyof ScenarioAssumptions; delta: number }[] = [
      { label: 'Q4 Volume Growth (±5%)', key: 'volumeGrowthPct', delta: 5 },
      { label: 'Q4 Selling Price (±5%)', key: 'priceChangePct', delta: 5 },
      { label: 'Raw Material Infl (±5%)', key: 'rawMaterialInflationPct', delta: 5 },
      { label: 'Marketing Spend (±10%)', key: 'marketingDeltaPct', delta: 10 },
      { label: 'Logistics Infl (±5%)', key: 'logisticsInflationPct', delta: 5 },
    ];
    return drivers.map((d) => {
      const low = simulateFullYearScenario(closedYtd, baseQ4, { ...assumptions, [d.key]: Number(assumptions[d.key]) - d.delta }).ebitda - customCase.ebitda;
      const high = simulateFullYearScenario(closedYtd, baseQ4, { ...assumptions, [d.key]: Number(assumptions[d.key]) + d.delta }).ebitda - customCase.ebitda;
      return { label: d.label, low, high };
    });
  }, [closedYtd, baseQ4, assumptions, customCase.ebitda]);

  // 2-Var Sensitivity Matrix (Volume -8..+8 vs Price -4..+4)
  const volSteps = [-8, -4, 0, 4, 8];
  const priceSteps = [-4, -2, 0, 2, 4];

  const goalResult = useMemo(() => {
    return solveGoalSeek(
      closedYtd,
      baseQ4,
      assumptions,
      goalMetric,
      goalTargetCr * 10_000_000,
      goalDriver
    );
  }, [closedYtd, baseQ4, assumptions, goalMetric, goalTargetCr, goalDriver]);

  const scaleDiv = displayUnit === 'crores' ? 1e7 : displayUnit === 'lakhs' ? 1e5 : displayUnit === 'millions' ? 1e6 : 1;
  const fxDiv = currency === 'INR' ? 1 : displayFxRate;
  const toVal = (inr: number) => Number(((inr / fxDiv) / scaleDiv).toFixed(2));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            What-If Scenario Planning &amp; Goal Seek
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Closed YTD actuals (Jan–Sep 2026) are locked. Assumptions apply strictly to Oct–Dec 2026 forecast. Saved scenarios stay on your device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(['Base', 'Upside', 'Downside'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAssumptions(BUILTIN_SCENARIOS[preset])}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Load {preset}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([JSON.stringify({ name: scenarioName, assumptions, projection: customCase }, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `BudgetLens_Scenario_${scenarioName.replace(/\s+/g, '_')}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> JSON
          </button>
          <button
            type="button"
            onClick={() => {
              exportToExcel(`BudgetLens_Scenario_${scenarioName.replace(/\s+/g, '_')}.xlsx`, [
                {
                  name: 'Scenario_Comparison',
                  rows: [
                    { Metric: 'Net Revenue', Budget: fyBudget.netRevenue, Base: baseCase.netRevenue, Upside: upsideCase.netRevenue, Downside: downsideCase.netRevenue, Custom: customCase.netRevenue },
                    { Metric: 'Gross Profit', Budget: fyBudget.grossProfit, Base: baseCase.grossProfit, Upside: upsideCase.grossProfit, Downside: downsideCase.grossProfit, Custom: customCase.grossProfit },
                    { Metric: 'EBITDA', Budget: fyBudget.ebitda, Base: baseCase.ebitda, Upside: upsideCase.ebitda, Downside: downsideCase.ebitda, Custom: customCase.ebitda },
                    { Metric: 'Net Income', Budget: fyBudget.netIncome, Base: baseCase.netIncome, Upside: upsideCase.netIncome, Downside: downsideCase.netIncome, Custom: customCase.netIncome },
                  ],
                },
              ]);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => setAssumptions(DEFAULT_SCENARIO_ASSUMPTIONS)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Sliders + Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Assumption Controls */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Q4 Driver Assumptions</h3>
          {([
            ['volumeGrowthPct', 'Volume Growth %', -20, 25, 0.5],
            ['priceChangePct', 'Selling Price Change %', -15, 15, 0.5],
            ['promoDiscountDeltaPct', 'Promo Discount Delta %', -10, 15, 0.5],
            ['rawMaterialInflationPct', 'Raw Material Inflation %', -10, 20, 0.5],
            ['logisticsInflationPct', 'Logistics Inflation %', -10, 20, 0.5],
            ['salaryIncreasePct', 'Salary Increase %', -5, 15, 0.5],
            ['marketingDeltaPct', 'Marketing Spend Delta %', -25, 25, 1],
            ['fxShockPct', 'FX Rate Shock %', -10, 10, 0.5],
            ['taxRatePct', 'Effective Tax Rate %', 15, 35, 0.5],
          ] as const).map(([key, label, min, max, step]) => (
            <div key={key}>
              <div className="flex justify-between font-medium mb-0.5">
                <span>{label}</span>
                <span className="tabular-nums font-semibold">{assumptions[key]}%</span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={assumptions[key]}
                onChange={(e) => setAssumptions((a) => ({ ...a, [key]: Number(e.target.value) }))}
                className="w-full"
              />
            </div>
          ))}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="Scenario name"
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
            />
            <button
              type="button"
              onClick={() => scenarioName.trim() && saveScenario(scenarioName.trim(), assumptions)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Save className="w-3.5 h-3.5" /> Save
            </button>
          </div>

          {savedScenarios.length > 0 && (
            <div className="pt-2 space-y-1">
              <div className="font-semibold text-slate-500">Saved on Device</div>
              {savedScenarios.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded bg-slate-50 dark:bg-slate-800 px-2 py-1">
                  <button type="button" onClick={() => setAssumptions(s.assumptions)} className="text-left font-medium hover:underline truncate">
                    {s.name}
                  </button>
                  <button type="button" onClick={() => deleteScenario(s.id)} aria-label={`Delete ${s.name}`}>
                    <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-600" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comparison Table + Goal Seek */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-semibold mb-3">FY 2026 Full-Year Scenario Comparison</h3>
            <table className="w-full text-xs text-right tabular-nums">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-2.5 py-2 text-left">Metric</th>
                  <th className="px-2.5 py-2">Budget</th>
                  <th className="px-2.5 py-2">Base</th>
                  <th className="px-2.5 py-2 text-emerald-700 dark:text-emerald-400">Upside</th>
                  <th className="px-2.5 py-2 text-red-600">Downside</th>
                  <th className="px-2.5 py-2 text-[#2563EB]">Custom</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {([
                  ['Net Revenue', 'netRevenue', false],
                  ['Gross Profit', 'grossProfit', false],
                  ['Gross Margin %', 'grossMarginPct', true],
                  ['EBITDA', 'ebitda', false],
                  ['EBITDA Margin %', 'ebitdaMarginPct', true],
                  ['EBIT', 'ebit', false],
                  ['Net Income', 'netIncome', false],
                ] as const).map(([label, key, isPct]) => (
                  <tr key={key}>
                    <td className="px-2.5 py-2 text-left font-medium">{label}</td>
                    {[fyBudget, baseCase, upsideCase, downsideCase, customCase].map((sc, i) => (
                      <td key={i} className={`px-2.5 py-2 ${i === 4 ? 'font-bold text-[#2563EB]' : ''}`}>
                        {isPct
                          ? formatPercent(sc[key] as number | null, 1)
                          : formatMoney(sc[key] as number, currency, displayUnit, displayFxRate)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Goal Seek */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm text-xs">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4 text-[#2563EB]" />
              <h3 className="text-sm font-semibold">Reverse Planning &amp; Goal Seek</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium mb-1">Target Metric</label>
                <select
                  value={goalMetric}
                  onChange={(e) => setGoalMetric(e.target.value as 'ebitda' | 'netRevenue' | 'netIncome')}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5"
                >
                  <option value="ebitda">Target FY26 EBITDA</option>
                  <option value="netRevenue">Target FY26 Net Revenue</option>
                  <option value="netIncome">Target FY26 Net Income</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Target Value (INR Cr)</label>
                <input
                  type="number"
                  value={goalTargetCr}
                  onChange={(e) => setGoalTargetCr(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Solve Using Driver</label>
                <select
                  value={goalDriver}
                  onChange={(e) => setGoalDriver(e.target.value as typeof goalDriver)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5"
                >
                  <option value="priceChangePct">Q4 Selling Price %</option>
                  <option value="volumeGrowthPct">Q4 Volume Growth %</option>
                  <option value="rawMaterialInflationPct">Q4 Raw Material Infl %</option>
                  <option value="marketingDeltaPct">Q4 Marketing Spend %</option>
                </select>
              </div>
            </div>
            <div className={`mt-3 rounded-lg p-2.5 font-medium ${goalResult.feasible ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'}`}>
              {goalResult.message}
            </div>
          </div>

          {/* EBITDA Movement Waterfall */}
          <EChartBox
            title="FY26 EBITDA Movement Waterfall (Budget → Base LE → Custom)"
            subtitle="Isolates Base Outlook Variance and Custom Scenario Delta"
            height={230}
            option={{
              tooltip: { trigger: 'axis' },
              grid: { top: 18, left: 52, right: 16, bottom: 28 },
              xAxis: { type: 'category', data: ['FY26 Budget', 'Base LE Gap', 'Base LE', 'Custom Δ', 'Custom EBITDA'] },
              yAxis: { type: 'value' },
              series: [
                {
                  type: 'bar',
                  data: [
                    { value: toVal(fyBudget.ebitda), itemStyle: { color: '#64748B' } },
                    { value: toVal(baseCase.ebitda - fyBudget.ebitda), itemStyle: { color: baseCase.ebitda >= fyBudget.ebitda ? '#15803D' : '#DC2626' } },
                    { value: toVal(baseCase.ebitda), itemStyle: { color: '#7C3AED' } },
                    { value: toVal(customCase.ebitda - baseCase.ebitda), itemStyle: { color: customCase.ebitda >= baseCase.ebitda ? '#15803D' : '#DC2626' } },
                    { value: toVal(customCase.ebitda), itemStyle: { color: '#2563EB' } },
                  ],
                },
              ],
            }}
          />

          {/* Tornado Chart + 2D Sensitivity Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <EChartBox
              title="EBITDA Sensitivity Tornado"
              subtitle="One-at-a-time driver impact on FY26 EBITDA"
              height={260}
              option={{
                tooltip: { trigger: 'axis' },
                grid: { top: 12, left: 130, right: 16, bottom: 24 },
                xAxis: { type: 'value' },
                yAxis: { type: 'category', data: tornadoData.map((d) => d.label), axisLabel: { fontSize: 10 } },
                series: [
                  { name: 'Downside', type: 'bar', stack: 't', data: tornadoData.map((d) => toVal(d.low)), itemStyle: { color: '#DC2626' } },
                  { name: 'Upside', type: 'bar', stack: 't', data: tornadoData.map((d) => toVal(d.high)), itemStyle: { color: '#15803D' } },
                ],
              }}
            />

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm overflow-x-auto">
              <h3 className="text-sm font-semibold mb-1">2D Sensitivity: Volume vs Price (FY26 EBITDA)</h3>
              <p className="text-xs text-slate-500 mb-3">Rows = Volume Growth % · Columns = Price Change %</p>
              <table className="w-full text-[11px] text-center tabular-nums border-collapse">
                <thead>
                  <tr>
                    <th className="p-1.5 border border-slate-200 dark:border-slate-700">Vol \ Price</th>
                    {priceSteps.map((p) => (
                      <th key={p} className="p-1.5 border border-slate-200 dark:border-slate-700">{p > 0 ? `+${p}%` : `${p}%`}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {volSteps.map((v) => (
                    <tr key={v}>
                      <td className="p-1.5 font-semibold border border-slate-200 dark:border-slate-700">{v > 0 ? `+${v}%` : `${v}%`}</td>
                      {priceSteps.map((p) => {
                        const val = simulateFullYearScenario(closedYtd, baseQ4, {
                          ...assumptions,
                          volumeGrowthPct: v,
                          priceChangePct: p,
                        }).ebitda;
                        const good = val >= fyBudget.ebitda;
                        return (
                          <td
                            key={p}
                            className={`p-1.5 border border-slate-200 dark:border-slate-700 font-medium ${good ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                              }`}
                          >
                            {formatMoney(val, currency, displayUnit, displayFxRate)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
