import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, RotateCcw } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { EChartBox } from '../../components/charts/EChartBox';
import { formatMoney, formatPercent } from '../../utils/formatters';

export const CostCentrePage: React.FC = () => {
  const {
    dimensions,
    financials,
    headcount,
    tradeSpend,
    reallocations,
    addReallocation,
    resetReallocations,
  } = useAppStore();
  const { activePeriodSet, displayFxRate, currency, displayUnit, selectedPeriod, horizon, marketId } =
    useFilteredFinancials();

  const [selectedDept, setSelectedDept] = useState<string>('DEPT-SUP');
  const [compareDept, setCompareDept] = useState<string>('DEPT-MKT');
  const [fromDept, setFromDept] = useState<string>('DEPT-ADM');
  const [toDept, setToDept] = useState<string>('DEPT-MKT');
  const [transferLakhs, setTransferLakhs] = useState<number>(10);
  const [transferNote, setTransferNote] = useState<string>('Support Q4 campaign execution');
  const [reallocError, setReallocError] = useState<string | null>(null);

  // Reallocation adjustments per department (preserving total approved budget = 0 net sum)
  const reallocDeltas = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reallocations) {
      map.set(r.fromDeptId, (map.get(r.fromDeptId) ?? 0) - r.amountInr);
      map.set(r.toDeptId, (map.get(r.toDeptId) ?? 0) + r.amountInr);
    }
    return map;
  }, [reallocations]);

  const deptSummaries = useMemo(() => {
    const opexAccs = new Set(['ACC-6100', 'ACC-6200', 'ACC-6300', 'ACC-6400', 'ACC-6500', 'ACC-6600', 'ACC-6700']);
    const stats = new Map<string, { bud: number; act: number; fixed: number; variable: number; controllable: number }>();
    const accMap = new Map(dimensions.dim_account.map((a) => [a.account_id, a]));

    for (const r of financials) {
      if (!activePeriodSet.has(r.period) || !opexAccs.has(r.account_id)) continue;
      if (marketId !== 'ALL' && r.market_id !== marketId) continue;
      const acc = accMap.get(r.account_id);
      const cur = stats.get(r.department_id) ?? { bud: 0, act: 0, fixed: 0, variable: 0, controllable: 0 };
      if (r.scenario_id === 'ACT' || r.scenario_id === 'FCST') {
        cur.act += r.amount_inr;
        if (acc?.fixed_or_variable === 'Fixed') cur.fixed += r.amount_inr;
        else cur.variable += r.amount_inr;
        if (acc?.controllable_flag) cur.controllable += r.amount_inr;
      } else if (r.scenario_id === 'BUD') {
        cur.bud += r.amount_inr;
      }
      stats.set(r.department_id, cur);
    }

    // Headcount actual vs budget
    const hcStats = new Map<string, { actHc: number; budHc: number; count: number }>();
    for (const h of headcount) {
      if (!activePeriodSet.has(h.period)) continue;
      if (marketId !== 'ALL' && h.market_id !== marketId) continue;
      const cur = hcStats.get(h.department_id) ?? { actHc: 0, budHc: 0, count: 0 };
      if (h.scenario_id === 'ACT' || h.scenario_id === 'FCST') {
        cur.actHc += h.average_headcount;
        cur.count += 1;
      } else if (h.scenario_id === 'BUD') {
        cur.budHc += h.average_headcount;
      }
      hcStats.set(h.department_id, cur);
    }

    // Commitments from trade_spend (for Marketing/Sales) converted using exact implied FX rate
    const committedMkt = tradeSpend
      .filter((t) => activePeriodSet.has(t.period) && (marketId === 'ALL' || t.market_id === marketId))
      .reduce((s, t) => {
        const fx = t.actual_spend > 0 ? t.actual_spend_inr / t.actual_spend : 1;
        return s + t.committed_spend * fx;
      }, 0);

    const monthsCount = Math.max(1, activePeriodSet.size);

    return dimensions.dim_department
      .map((d) => {
        const st = stats.get(d.department_id) ?? { bud: 0, act: 0, fixed: 0, variable: 0, controllable: 0 };
        const hc = hcStats.get(d.department_id) ?? { actHc: 0, budHc: 0, count: 1 };
        const avgActHc = hc.actHc / monthsCount;
        const avgBudHc = hc.budHc / monthsCount;
        const committed = d.department_id === 'DEPT-MKT' ? committedMkt * 0.4 : st.bud * 0.03;
        const delta = reallocDeltas.get(d.department_id) ?? 0;
        const revisedBud = st.bud + delta;
        const uncommitted = revisedBud - st.act - committed;
        const utilPct = revisedBud > 0 ? (st.act / revisedBud) * 100 : null;

        return {
          ...d,
          originalBudget: st.bud,
          revisedBudget: revisedBud,
          actualSpend: st.act,
          committedSpend: committed,
          uncommittedBudget: uncommitted,
          utilizationPct: utilPct,
          costPerEmployee: avgActHc > 0 ? st.act / avgActHc : null,
          avgMonthlySpend: st.act / monthsCount,
          fixedPct: st.act > 0 ? (st.fixed / st.act) * 100 : 0,
          controllablePct: st.act > 0 ? (st.controllable / st.act) * 100 : 0,
          actHc: avgActHc,
          budHc: avgBudHc,
        };
      })
      .filter((d) => d.originalBudget > 0 || d.actualSpend > 0)
      .sort((a, b) => (b.utilizationPct ?? 0) - (a.utilizationPct ?? 0));
  }, [dimensions, financials, headcount, tradeSpend, activePeriodSet, marketId, reallocDeltas]);

  const totalOrigBud = deptSummaries.reduce((s, d) => s + d.originalBudget, 0);
  const totalRevBud = deptSummaries.reduce((s, d) => s + d.revisedBudget, 0);

  const deptA = deptSummaries.find((d) => d.department_id === selectedDept) ?? deptSummaries[0];
  const deptB = deptSummaries.find((d) => d.department_id === compareDept) ?? deptSummaries[1];

  const handleReallocate = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromDept === toDept || transferLakhs <= 0) return;
    setReallocError(null);
    if (fromDept === toDept) {
      setReallocError('Source and destination departments must be different.');
      return;
    }
    if (transferLakhs <= 0) {
      setReallocError('Transfer amount must be greater than zero.');
      return;
    }
    const sourceDept = deptSummaries.find((d) => d.department_id === fromDept);
    const amountInr = transferLakhs * 100_000;
    if (sourceDept && amountInr > sourceDept.revisedBudget) {
      setReallocError(`Transfer exceeds ${sourceDept.department_name}'s available revised budget.`);
      return;
    }
    addReallocation({
      fromDeptId: fromDept,
      toDeptId: toDept,
      amountInr,
      note: transferNote,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Cost Centre &amp; Department Analysis
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Period: {selectedPeriod} ({horizon}) · OPEX utilization, headcount alignment, uncommitted funds, and working budget reallocation
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EChartBox
          title="Department Budget Utilization Ranking (%)"
          subtitle="Actual Spend / Revised Budget × 100"
          height={300}
          option={{
            tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => `${Number(v).toFixed(1)}%` },
            grid: { top: 12, left: 130, right: 24, bottom: 24 },
            xAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
            yAxis: { type: 'category', data: deptSummaries.map((d) => d.department_name).reverse(), axisLabel: { fontSize: 10 } },
            series: [
              {
                type: 'bar',
                data: deptSummaries.map((d) => ({
                  value: Number((d.utilizationPct ?? 0).toFixed(1)),
                  itemStyle: { color: (d.utilizationPct ?? 0) > 100 ? '#DC2626' : '#2563EB', borderRadius: 4 },
                })).reverse(),
              },
            ],
          }}
        />
        <EChartBox
          title="Headcount (Actual vs Budget)"
          subtitle="Average active FTEs across selected periods"
          height={300}
          option={{
            tooltip: { trigger: 'axis' },
            legend: { bottom: 0, textStyle: { fontSize: 11 } },
            grid: { top: 16, left: 130, right: 20, bottom: 36 },
            xAxis: { type: 'value' },
            yAxis: { type: 'category', data: deptSummaries.map((d) => d.department_name).reverse(), axisLabel: { fontSize: 10 } },
            series: [
              { name: 'Actual HC', type: 'bar', data: deptSummaries.map((d) => Number(d.actHc.toFixed(1))).reverse(), itemStyle: { color: '#2563EB' } },
              { name: 'Budget HC', type: 'bar', data: deptSummaries.map((d) => Number(d.budHc.toFixed(1))).reverse(), itemStyle: { color: '#94A3B8' } },
            ],
          }}
        />
      </div>

      {/* Department Comparison & Reallocation Tool */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Two-Department Comparison */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold">Department Comparison</h3>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1"
              >
                {deptSummaries.map((d) => (
                  <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                ))}
              </select>
              <span className="text-slate-400">vs</span>
              <select
                value={compareDept}
                onChange={(e) => setCompareDept(e.target.value)}
                className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1"
              >
                {deptSummaries.map((d) => (
                  <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                ))}
              </select>
            </div>
          </div>

          {deptA && deptB && (
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 text-left">Metric</th>
                  <th className="py-2 text-right">{deptA.department_name}</th>
                  <th className="py-2 text-right">{deptB.department_name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr><td className="py-2">Original Budget</td><td className="text-right">{formatMoney(deptA.originalBudget, currency, displayUnit, displayFxRate)}</td><td className="text-right">{formatMoney(deptB.originalBudget, currency, displayUnit, displayFxRate)}</td></tr>
                <tr><td className="py-2">Revised Budget</td><td className="text-right font-semibold">{formatMoney(deptA.revisedBudget, currency, displayUnit, displayFxRate)}</td><td className="text-right font-semibold">{formatMoney(deptB.revisedBudget, currency, displayUnit, displayFxRate)}</td></tr>
                <tr><td className="py-2">Actual Spend</td><td className="text-right">{formatMoney(deptA.actualSpend, currency, displayUnit, displayFxRate)}</td><td className="text-right">{formatMoney(deptB.actualSpend, currency, displayUnit, displayFxRate)}</td></tr>
                <tr><td className="py-2">Commitments</td><td className="text-right">{formatMoney(deptA.committedSpend, currency, displayUnit, displayFxRate)}</td><td className="text-right">{formatMoney(deptB.committedSpend, currency, displayUnit, displayFxRate)}</td></tr>
                <tr><td className="py-2">Uncommitted Budget</td><td className="text-right">{formatMoney(deptA.uncommittedBudget, currency, displayUnit, displayFxRate)}</td><td className="text-right">{formatMoney(deptB.uncommittedBudget, currency, displayUnit, displayFxRate)}</td></tr>
                <tr><td className="py-2">Utilization %</td><td className="text-right">{formatPercent(deptA.utilizationPct, 1)}</td><td className="text-right">{formatPercent(deptB.utilizationPct, 1)}</td></tr>
                <tr><td className="py-2">Cost / Employee</td><td className="text-right">{formatMoney(deptA.costPerEmployee, currency, displayUnit, displayFxRate)}</td><td className="text-right">{formatMoney(deptB.costPerEmployee, currency, displayUnit, displayFxRate)}</td></tr>
              </tbody>
            </table>
          )}
        </div>

        {/* Budget Reallocation Working Scenario */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold">Budget Reallocation Simulator</h3>
              <p className="text-xs text-slate-500">Preserves total approved budget ({formatMoney(totalOrigBud, currency, displayUnit, displayFxRate)})</p>
            </div>
            {reallocations.length > 0 && (
              <button
                type="button"
                onClick={resetReallocations}
                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Original
              </button>
            )}
          </div>

          <form onSubmit={handleReallocate} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium mb-1">Transfer From</label>
              <select
                value={fromDept}
                onChange={(e) => setFromDept(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5"
              >
                {deptSummaries.map((d) => (
                  <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Transfer To</label>
              <select
                value={toDept}
                onChange={(e) => setToDept(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5"
              >
                {deptSummaries.map((d) => (
                  <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Amount (INR Lakhs)</label>
              <input
                type="number"
                min={1}
                value={transferLakhs}
                onChange={(e) => setTransferLakhs(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Rationale</label>
              <input
                type="text"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5"
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between pt-1">
              <span className="text-slate-500 tabular-nums">
                Reconciled Total: <strong>{formatMoney(totalRevBud, currency, displayUnit, displayFxRate)}</strong>
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" /> Apply Reallocation
              </button>
            </div>
            {reallocError && (
              <div className="sm:col-span-2 text-red-600 font-medium">{reallocError}</div>
            )}
          </form>

          {reallocations.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs">
              {reallocations.map((r) => (
                <div key={r.id} className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>{r.fromDeptId} → {r.toDeptId} ({r.note})</span>
                  <span className="font-semibold tabular-nums">{formatMoney(r.amountInr, currency, displayUnit, displayFxRate)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full Department Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm overflow-x-auto">
        <h3 className="text-sm font-semibold mb-3">Department Financial Summary</h3>
        <table className="w-full text-xs text-right border-collapse tabular-nums">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="px-2.5 py-2 text-left font-semibold">Department</th>
              <th className="px-2.5 py-2 font-semibold">Original Budget</th>
              <th className="px-2.5 py-2 font-semibold">Revised Budget</th>
              <th className="px-2.5 py-2 font-semibold">Actual Spend</th>
              <th className="px-2.5 py-2 font-semibold">Uncommitted</th>
              <th className="px-2.5 py-2 font-semibold">Util %</th>
              <th className="px-2.5 py-2 font-semibold">Fixed %</th>
              <th className="px-2.5 py-2 font-semibold">Controllable %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {deptSummaries.map((d) => (
              <tr key={d.department_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="px-2.5 py-2 text-left font-medium text-slate-900 dark:text-white">{d.department_name}</td>
                <td className="px-2.5 py-2">{formatMoney(d.originalBudget, currency, displayUnit, displayFxRate)}</td>
                <td className="px-2.5 py-2 font-semibold">{formatMoney(d.revisedBudget, currency, displayUnit, displayFxRate)}</td>
                <td className="px-2.5 py-2">{formatMoney(d.actualSpend, currency, displayUnit, displayFxRate)}</td>
                <td className={`px-2.5 py-2 ${d.uncommittedBudget < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {formatMoney(d.uncommittedBudget, currency, displayUnit, displayFxRate)}
                </td>
                <td className={`px-2.5 py-2 font-semibold ${(d.utilizationPct ?? 0) > 100 ? 'text-red-600' : ''}`}>
                  {formatPercent(d.utilizationPct, 1)}
                </td>
                <td className="px-2.5 py-2">{formatPercent(d.fixedPct, 0)}</td>
                <td className="px-2.5 py-2">{formatPercent(d.controllablePct, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
