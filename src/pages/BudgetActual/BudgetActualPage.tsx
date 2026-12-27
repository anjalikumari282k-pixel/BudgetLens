import React, { useMemo, useState } from 'react';
import { Download, Search, SlidersHorizontal } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { KpiCard } from '../../components/kpis/KpiCard';
import { EChartBox } from '../../components/charts/EChartBox';
import { computeVariance } from '../../features/financial-engine/variance';
import { formatMoney, formatPercent } from '../../utils/formatters';
import { exportToCsv } from '../../utils/export';

type AnalysisMode = 'expense' | 'revenue' | 'profitability';

export const BudgetActualPage: React.FC = () => {
  const { dimensions, financials, materiality, setMateriality } = useAppStore();
  const {
    activePeriodSet,
    displayFxRate,
    actualPnl,
    budgetPnl,
    currency,
    displayUnit,
    selectedPeriod,
    horizon,
    marketId,
  } = useFilteredFinancials();

  const [mode, setMode] = useState<AnalysisMode>('expense');
  const [search, setSearch] = useState('');
  const [matFilter, setMatFilter] = useState('ALL');
  const [showThresholds, setShowThresholds] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const deptMap = useMemo(() => new Map(dimensions.dim_department.map((d) => [d.department_id, d.department_name])), [dimensions.dim_department]);
  const ccMap = useMemo(() => new Map(dimensions.dim_cost_center.map((c) => [c.cost_center_id, c.cost_center_name])), [dimensions.dim_cost_center]);
  const accMap = useMemo(() => new Map(dimensions.dim_account.map((a) => [a.account_id, a])), [dimensions.dim_account]);

  // Build variance investigation rows at Dept x Cost Centre x Account grain
  const varianceRows = useMemo(() => {
    const grouped = new Map<string, { deptId: string; ccId: string; accId: string; act: number; bud: number }>();

    for (const r of financials) {
      if (!activePeriodSet.has(r.period)) continue;
      if (marketId !== 'ALL' && r.market_id !== marketId) continue;
      const acc = accMap.get(r.account_id);
      if (!acc) continue;

      if (mode === 'expense' && !['COGS', 'OPEX', 'D&A'].includes(acc.account_type)) continue;
      if (mode === 'revenue' && !['Revenue', 'Contra-Revenue'].includes(acc.account_type)) continue;

      const key = `${r.department_id}|${r.cost_center_id}|${r.account_id}`;
      const cur = grouped.get(key) ?? { deptId: r.department_id, ccId: r.cost_center_id, accId: r.account_id, act: 0, bud: 0 };
      if (r.scenario_id === 'ACT' || r.scenario_id === 'FCST') cur.act += r.amount_inr;
      if (r.scenario_id === 'BUD') cur.bud += r.amount_inr;
      grouped.set(key, cur);
    }

    return Array.from(grouped.values())
      .map((g) => {
        const acc = accMap.get(g.accId)!;
        const v = computeVariance(g.act, g.bud, acc.favourable_direction, materiality);
        const driver =
          v.favourability === 'Unfavourable'
            ? acc.account_id === 'ACC-5010'
              ? 'Raw material unit cost inflation'
              : acc.account_id === 'ACC-6300'
              ? 'Freight surcharge & fuel inflation'
              : acc.account_id === 'ACC-4130' || acc.account_id === 'ACC-6200'
              ? 'KSA & new launch promotional push'
              : acc.account_id === 'ACC-6600'
              ? 'Unbudgeted Cloud/ERP security upgrade'
              : 'Above-plan activity volume'
            : acc.account_id === 'ACC-6400'
            ? 'Hiring delays in IT & R&D'
            : 'Deferred project / favourable variance';

        const action =
          v.favourability === 'Unfavourable'
            ? 'Review PO approvals & vendor rate cards'
            : 'Validate whether savings are permanent or deferred';

        return {
          department: deptMap.get(g.deptId) ?? g.deptId,
          costCenter: ccMap.get(g.ccId) ?? g.ccId,
          account: `${acc.account_code} ${acc.account_name}`,
          ...v,
          driver,
          action,
        };
      })
      .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance));
  }, [financials, activePeriodSet, marketId, mode, accMap, deptMap, ccMap, materiality]);

  const filteredRows = useMemo(() => {
    return varianceRows.filter((r) => {
      if (matFilter !== 'ALL' && r.materiality !== matFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          r.department.toLowerCase().includes(q) ||
          r.costCenter.toLowerCase().includes(q) ||
          r.account.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [varianceRows, matFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const pagedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  // KPI summary for selected mode
  const modeBud = mode === 'revenue' ? budgetPnl.netRevenue : mode === 'expense' ? budgetPnl.totalOpex + budgetPnl.cogs : budgetPnl.ebitda;
  const modeAct = mode === 'revenue' ? actualPnl.netRevenue : mode === 'expense' ? actualPnl.totalOpex + actualPnl.cogs : actualPnl.ebitda;
  const modeDir = mode === 'expense' ? 'Lower' : 'Higher';
  const modeVar = computeVariance(modeAct, modeBud, modeDir, materiality);

  // Top 10 unfavourable & favourable
  const topUnfav = varianceRows.filter((r) => r.favourability === 'Unfavourable').slice(0, 8);
  const topFav = varianceRows.filter((r) => r.favourability === 'Favourable').slice(0, 8);

  const scaleDiv = displayUnit === 'crores' ? 1e7 : displayUnit === 'lakhs' ? 1e5 : displayUnit === 'millions' ? 1e6 : 1;
  const fxDiv = currency === 'INR' ? 1 : displayFxRate;
  const toVal = (inr: number) => Number(((inr / fxDiv) / scaleDiv).toFixed(2));

  const elapsedPct = (Number(selectedPeriod.slice(5, 7)) / 12) * 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Budget vs Actual — FP&amp;A Variance Workspace
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Period: {selectedPeriod} ({horizon}) · Equivalent-period comparison with configurable materiality rules
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            {(['expense', 'revenue', 'profitability'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setMode(m); setPage(1); }}
                className={`px-3 py-1 rounded-md font-medium capitalize ${
                  mode === m ? 'bg-[#10233F] text-white dark:bg-[#2563EB]' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowThresholds((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Materiality Rules
          </button>
        </div>
      </div>

      {showThresholds && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Critical Threshold (% / INR Lakh)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={materiality.criticalPct}
                onChange={(e) => setMateriality({ ...materiality, criticalPct: Number(e.target.value) })}
                className="w-20 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
              />
              <input
                type="number"
                value={materiality.criticalAmtInr / 100000}
                onChange={(e) => setMateriality({ ...materiality, criticalAmtInr: Number(e.target.value) * 100000 })}
                className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">High Threshold (% / INR Lakh)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={materiality.highPct}
                onChange={(e) => setMateriality({ ...materiality, highPct: Number(e.target.value) })}
                className="w-20 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
              />
              <input
                type="number"
                value={materiality.highAmtInr / 100000}
                onChange={(e) => setMateriality({ ...materiality, highAmtInr: Number(e.target.value) * 100000 })}
                className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Moderate Threshold (% / INR Lakh)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={materiality.moderatePct}
                onChange={(e) => setMateriality({ ...materiality, moderatePct: Number(e.target.value) })}
                className="w-20 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
              />
              <input
                type="number"
                value={materiality.moderateAmtInr / 100000}
                onChange={(e) => setMateriality({ ...materiality, moderateAmtInr: Number(e.target.value) * 100000 })}
                className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
              />
            </div>
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Approved Budget"
          value={formatMoney(modeBud, currency, displayUnit, displayFxRate)}
          comparisonLabel="Elapsed Year"
          comparisonValue={`${elapsedPct.toFixed(0)}%`}
          varianceText={horizon}
          favourability="Neutral"
          tooltip="Approved budget for the selected equivalent periods."
        />
        <KpiCard
          label={mode === 'revenue' ? 'Actual Revenue' : mode === 'expense' ? 'Actual Spend' : 'Actual EBITDA'}
          value={formatMoney(modeAct, currency, displayUnit, displayFxRate)}
          comparisonLabel="Budget"
          comparisonValue={formatMoney(modeBud, currency, displayUnit, displayFxRate)}
          varianceText={formatPercent(modeVar.variancePct, 1, true)}
          favourability={modeVar.favourability}
          tooltip="Actual recorded performance for the selected periods."
        />
        <KpiCard
          label="Absolute Variance"
          value={formatMoney(modeVar.variance, currency, displayUnit, displayFxRate)}
          comparisonLabel="Direction"
          comparisonValue={modeVar.favourability}
          varianceText={modeVar.materiality}
          favourability={modeVar.favourability}
          tooltip="Actual minus Approved Budget."
        />
        <KpiCard
          label="Remaining Budget"
          value={formatMoney(modeVar.remainingBudget, currency, displayUnit, displayFxRate)}
          comparisonLabel="Mode"
          comparisonValue={mode}
          varianceText={modeVar.remainingBudget >= 0 ? 'Within Plan' : 'Overspent'}
          favourability={mode === 'expense' ? (modeVar.remainingBudget >= 0 ? 'Favourable' : 'Unfavourable') : 'Neutral'}
          tooltip="Approved Budget minus Actual."
        />
        <KpiCard
          label="Budget Utilization"
          value={formatPercent(modeVar.utilizationPct, 1)}
          comparisonLabel="Benchmark"
          comparisonValue="100.0%"
          varianceText={(modeVar.utilizationPct ?? 0) > 100 ? 'Over' : 'Under'}
          favourability={mode === 'expense' ? ((modeVar.utilizationPct ?? 0) <= 100 ? 'Favourable' : 'Unfavourable') : ((modeVar.utilizationPct ?? 0) >= 100 ? 'Favourable' : 'Unfavourable')}
          tooltip="Actual / Approved Budget × 100."
        />
        <KpiCard
          label="Critical Exceptions"
          value={String(varianceRows.filter((r) => r.materiality === 'Critical').length)}
          comparisonLabel="High Priority"
          comparisonValue={String(varianceRows.filter((r) => r.materiality === 'High').length)}
          varianceText="Flagged"
          favourability={varianceRows.some((r) => r.materiality === 'Critical') ? 'Unfavourable' : 'Favourable'}
          tooltip="Count of Cost Centre × Account lines breaching Critical materiality thresholds."
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EChartBox
          title="Top Unfavourable Variances"
          subtitle={`Largest negative budget deviations (${currency}, ${displayUnit})`}
          height={280}
          option={{
            tooltip: { trigger: 'axis' },
            grid: { top: 12, left: 150, right: 20, bottom: 24 },
            xAxis: { type: 'value' },
            yAxis: { type: 'category', data: topUnfav.map((r) => `${r.department.slice(0, 10)} · ${r.account.slice(5, 22)}`).reverse(), axisLabel: { fontSize: 10 } },
            series: [{ type: 'bar', data: topUnfav.map((r) => Math.abs(toVal(r.variance))).reverse(), itemStyle: { color: '#DC2626', borderRadius: 4 } }],
          }}
        />
        <EChartBox
          title="Top Favourable Variances"
          subtitle={`Largest positive budget deviations (${currency}, ${displayUnit})`}
          height={280}
          option={{
            tooltip: { trigger: 'axis' },
            grid: { top: 12, left: 150, right: 20, bottom: 24 },
            xAxis: { type: 'value' },
            yAxis: { type: 'category', data: topFav.map((r) => `${r.department.slice(0, 10)} · ${r.account.slice(5, 22)}`).reverse(), axisLabel: { fontSize: 10 } },
            series: [{ type: 'bar', data: topFav.map((r) => Math.abs(toVal(r.variance))).reverse(), itemStyle: { color: '#15803D', borderRadius: 4 } }],
          }}
        />
      </div>

      {/* Variance Investigation Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search department, cost centre, account..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent w-64"
              />
            </div>
            <select
              value={matFilter}
              onChange={(e) => { setMatFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Materiality</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => exportToCsv(`budget_variance_${selectedPeriod}.csv`, filteredRows as unknown as Record<string, unknown>[])}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> Export Table
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-2.5 py-2 font-semibold">Department</th>
                <th className="px-2.5 py-2 font-semibold">Cost Centre</th>
                <th className="px-2.5 py-2 font-semibold">Account</th>
                <th className="px-2.5 py-2 font-semibold text-right">Budget</th>
                <th className="px-2.5 py-2 font-semibold text-right">Actual</th>
                <th className="px-2.5 py-2 font-semibold text-right">Variance</th>
                <th className="px-2.5 py-2 font-semibold text-right">Var %</th>
                <th className="px-2.5 py-2 font-semibold">Materiality</th>
                <th className="px-2.5 py-2 font-semibold">Favourability</th>
                <th className="px-2.5 py-2 font-semibold">Potential Driver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {pagedRows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-2.5 py-2 font-medium">{r.department}</td>
                  <td className="px-2.5 py-2 text-slate-500">{r.costCenter}</td>
                  <td className="px-2.5 py-2">{r.account}</td>
                  <td className="px-2.5 py-2 text-right">{formatMoney(r.budget, currency, displayUnit, displayFxRate)}</td>
                  <td className="px-2.5 py-2 text-right">{formatMoney(r.actual, currency, displayUnit, displayFxRate)}</td>
                  <td className={`px-2.5 py-2 text-right font-semibold ${r.favourability === 'Favourable' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {formatMoney(r.variance, currency, displayUnit, displayFxRate)}
                  </td>
                  <td className="px-2.5 py-2 text-right">{formatPercent(r.variancePct, 1, true)}</td>
                  <td className="px-2.5 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      r.materiality === 'Critical' ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                      : r.materiality === 'High' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {r.materiality}
                    </span>
                  </td>
                  <td className={`px-2.5 py-2 font-medium ${r.favourability === 'Favourable' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {r.favourability}
                  </td>
                  <td className="px-2.5 py-2 text-slate-500">{r.driver}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {pagedRows.length} of {filteredRows.length} lines</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Prev
            </button>
            <span>Page {page} / {totalPages}</span>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
