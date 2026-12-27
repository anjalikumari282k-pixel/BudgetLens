import React, { useMemo, useState } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { EChartBox } from '../../components/charts/EChartBox';
import { computePvmBridge, PvmSkuInput } from '../../features/financial-engine/pvm';
import { formatMoney, formatPercent } from '../../utils/formatters';

export const RevenueMarginPage: React.FC = () => {
  const { dimensions, salesByProduct, salesByCustomer } = useAppStore();
  const {
    activePeriodSet,
    priorYearSet,
    budgetFxMap,
    displayFxRate,
    currency,
    displayUnit,
    selectedPeriod,
    horizon,
    marketId,
  } = useFilteredFinancials();

  const [pvmBasis, setPvmBasis] = useState<'BUD' | 'PY'>('BUD');

  const prodMap = useMemo(() => new Map(dimensions.dim_product.map((p) => [p.product_id, p])), [dimensions.dim_product]);
  const custMap = useMemo(() => new Map(dimensions.dim_customer.map((c) => [c.customer_id, c])), [dimensions.dim_customer]);

  // Gross-to-Net Waterfall & Category Profitability
  const commercialStats = useMemo(() => {
    let gross = 0, returns = 0, stdDisc = 0, promoDisc = 0, rebates = 0, net = 0, cogs = 0, dist = 0;
    const catMap = new Map<string, { net: number; cogs: number; dist: number; promo: number }>();
    const prodStats = new Map<string, { name: string; category: string; net: number; cogs: number; qty: number }>();

    for (const s of salesByProduct) {
      if (!activePeriodSet.has(s.period)) continue;
      if (s.scenario_id !== 'ACT' && s.scenario_id !== 'FCST') continue;
      if (marketId !== 'ALL' && s.market_id !== marketId) continue;

      const fx = s.net_sales > 0 ? s.net_sales_inr / s.net_sales : 1;
      gross += s.gross_sales_inr;
      returns += s.sales_returns * fx;
      stdDisc += s.standard_discount * fx;
      promoDisc += s.promotional_discount * fx;
      rebates += s.rebate_amount * fx;
      net += s.net_sales_inr;
      cogs += s.cogs_inr;
      dist += s.dist_cost_inr;

      const p = prodMap.get(s.product_id);
      const cat = p?.category ?? 'Other';
      const cCur = catMap.get(cat) ?? { net: 0, cogs: 0, dist: 0, promo: 0 };
      cCur.net += s.net_sales_inr;
      cCur.cogs += s.cogs_inr;
      cCur.dist += s.dist_cost_inr;
      cCur.promo += s.promotional_discount * fx;
      catMap.set(cat, cCur);

      const pCur = prodStats.get(s.product_id) ?? {
        name: p?.product_name ?? s.product_id,
        category: cat,
        net: 0,
        cogs: 0,
        qty: 0,
      };
      pCur.net += s.net_sales_inr;
      pCur.cogs += s.cogs_inr;
      pCur.qty += s.quantity;
      prodStats.set(s.product_id, pCur);
    }

    return {
      gross, returns, stdDisc, promoDisc, rebates, net, cogs, dist,
      categories: Array.from(catMap.entries()).map(([cat, v]) => ({
        category: cat,
        net: v.net,
        gp: v.net - v.cogs,
        gmPct: v.net > 0 ? ((v.net - v.cogs) / v.net) * 100 : 0,
        cmPct: v.net > 0 ? ((v.net - v.cogs - v.dist) / v.net) * 100 : 0,
      })),
      products: Array.from(prodStats.values()).map((p) => ({
        ...p,
        gp: p.net - p.cogs,
        gmPct: p.net > 0 ? ((p.net - p.cogs) / p.net) * 100 : 0,
      })).sort((a, b) => b.gmPct - a.gmPct),
    };
  }, [salesByProduct, activePeriodSet, marketId, prodMap]);

  // Price-Volume-Mix Bridge
  const pvmBridge = useMemo(() => {
    const skuMap = new Map<string, PvmSkuInput>();
    const basePeriods = pvmBasis === 'PY' ? priorYearSet : activePeriodSet;
    const baseScenario = pvmBasis === 'PY' ? 'ACT' : 'BUD';

    for (const s of salesByProduct) {
      if (marketId !== 'ALL' && s.market_id !== marketId) continue;
      const budFx = budgetFxMap.get(`${s.period}|${s.local_currency}`) ?? 1;

      if (activePeriodSet.has(s.period) && (s.scenario_id === 'ACT' || s.scenario_id === 'FCST')) {
        const cur = skuMap.get(s.product_id) ?? {
          productId: s.product_id,
          baselineQty: 0,
          baselineRevenueInr: 0,
          baselineRevenueConstantInr: 0,
          actualQty: 0,
          actualRevenueInr: 0,
          actualRevenueConstantInr: 0,
        };
        cur.actualQty += s.quantity;
        cur.actualRevenueInr += s.net_sales_inr;
        cur.actualRevenueConstantInr! += s.net_sales * budFx;
        skuMap.set(s.product_id, cur);
      }

      if (basePeriods.has(s.period) && s.scenario_id === baseScenario) {
        const cur = skuMap.get(s.product_id) ?? {
          productId: s.product_id,
          baselineQty: 0,
          baselineRevenueInr: 0,
          baselineRevenueConstantInr: 0,
          actualQty: 0,
          actualRevenueInr: 0,
          actualRevenueConstantInr: 0,
        };
        cur.baselineQty += s.quantity;
        cur.baselineRevenueInr += s.net_sales_inr;
        cur.baselineRevenueConstantInr! += s.net_sales * budFx;
        skuMap.set(s.product_id, cur);
      }
    }
    return computePvmBridge(Array.from(skuMap.values()));
  }, [salesByProduct, activePeriodSet, priorYearSet, marketId, pvmBasis, budgetFxMap]);

  // Customer Profitability Matrix & Channel Performance
  const { customerRows, channelRows } = useMemo(() => {
    const cMap = new Map<string, { name: string; channel: string; net: number; cogs: number; dist: number; disc: number }>();
    const chMap = new Map<string, { net: number; cogs: number; dist: number }>();

    for (const s of salesByCustomer) {
      if (!activePeriodSet.has(s.period)) continue;
      if (s.scenario_id !== 'ACT' && s.scenario_id !== 'FCST') continue;
      if (marketId !== 'ALL' && s.market_id !== marketId) continue;

      const cust = custMap.get(s.customer_id);
      const cCur = cMap.get(s.customer_id) ?? {
        name: cust?.customer_name ?? s.customer_id,
        channel: s.sales_channel,
        net: 0,
        cogs: 0,
        dist: 0,
        disc: 0,
      };
      cCur.net += s.net_sales_inr;
      cCur.cogs += s.cogs_inr;
      cCur.dist += s.dist_cost_inr;
      cCur.disc += s.deductions_inr;
      cMap.set(s.customer_id, cCur);

      const chCur = chMap.get(s.sales_channel) ?? { net: 0, cogs: 0, dist: 0 };
      chCur.net += s.net_sales_inr;
      chCur.cogs += s.cogs_inr;
      chCur.dist += s.dist_cost_inr;
      chMap.set(s.sales_channel, chCur);
    }

    const totalNet = Array.from(cMap.values()).reduce((s, c) => s + c.net, 0) || 1;
    const customers = Array.from(cMap.values())
      .map((c) => {
        const contribution = c.net - c.cogs - c.dist;
        return {
          ...c,
          contribution,
          cmPct: c.net > 0 ? (contribution / c.net) * 100 : 0,
          sharePct: (c.net / totalNet) * 100,
        };
      })
      .sort((a, b) => b.net - a.net);

    const channels = Array.from(chMap.entries())
      .map(([channel, v]) => ({
        channel,
        net: v.net,
        cmPct: v.net > 0 ? ((v.net - v.cogs - v.dist) / v.net) * 100 : 0,
      }))
      .sort((a, b) => b.net - a.net);

    return { customerRows: customers, channelRows: channels };
  }, [salesByCustomer, activePeriodSet, marketId, custMap]);

  const top5Share = customerRows.slice(0, 5).reduce((s, c) => s + c.sharePct, 0);

  const scaleDiv = displayUnit === 'crores' ? 1e7 : displayUnit === 'lakhs' ? 1e5 : displayUnit === 'millions' ? 1e6 : 1;
  const fxDiv = currency === 'INR' ? 1 : displayFxRate;
  const toVal = (inr: number) => Number(((inr / fxDiv) / scaleDiv).toFixed(2));

  // PVM Waterfall Option
  const pvmSteps = [
    { name: pvmBasis === 'BUD' ? 'Budget Rev' : 'Prior Year Rev', val: toVal(pvmBridge.baselineRevenue), color: '#64748B' },
    { name: 'Volume', val: toVal(pvmBridge.volumeEffect), color: pvmBridge.volumeEffect >= 0 ? '#15803D' : '#DC2626' },
    { name: 'Mix', val: toVal(pvmBridge.mixEffect), color: pvmBridge.mixEffect >= 0 ? '#15803D' : '#DC2626' },
    { name: 'Price', val: toVal(pvmBridge.priceEffect), color: pvmBridge.priceEffect >= 0 ? '#15803D' : '#DC2626' },
    { name: 'New SKU', val: toVal(pvmBridge.newProductEffect), color: '#2563EB' },
    { name: 'FX Impact', val: toVal(pvmBridge.fxEffect), color: '#7C3AED' },
    { name: 'Actual Rev', val: toVal(pvmBridge.actualRevenue), color: '#10233F' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Revenue &amp; Margin Analysis (Commercial Finance)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Period: {selectedPeriod} ({horizon}) · Gross-to-Net Waterfall, Price-Volume-Mix Bridge, Category &amp; Customer Contribution (Top 5 Share: {top5Share.toFixed(1)}%)
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setPvmBasis('BUD')}
            className={`px-3 py-1 rounded-md font-medium ${pvmBasis === 'BUD' ? 'bg-[#10233F] text-white dark:bg-[#2563EB]' : ''}`}
          >
            PVM vs Budget
          </button>
          <button
            type="button"
            onClick={() => setPvmBasis('PY')}
            className={`px-3 py-1 rounded-md font-medium ${pvmBasis === 'PY' ? 'bg-[#10233F] text-white dark:bg-[#2563EB]' : ''}`}
          >
            PVM vs Prior Year
          </button>
        </div>
      </div>

      {/* PVM Bridge + Gross-to-Net Waterfall */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EChartBox
          title={`Price-Volume-Mix (PVM) Revenue Bridge vs ${pvmBasis === 'BUD' ? 'Budget' : 'Prior Year'}`}
          subtitle={`Exact reconciliation diff: ${formatMoney(pvmBridge.reconciliationDiff, currency, displayUnit, displayFxRate)}`}
          height={300}
          option={{
            tooltip: { trigger: 'axis' },
            grid: { top: 20, left: 52, right: 16, bottom: 32 },
            xAxis: { type: 'category', data: pvmSteps.map((s) => s.name), axisLabel: { fontSize: 10 } },
            yAxis: { type: 'value' },
            series: [
              {
                type: 'bar',
                data: pvmSteps.map((s) => ({ value: s.val, itemStyle: { color: s.color, borderRadius: 4 } })),
              },
            ],
          }}
          tableData={pvmSteps.map((s) => ({ Bridge_Component: s.name, Value: s.val }))}
        />

        <EChartBox
          title="Gross-to-Net Revenue Waterfall"
          subtitle="Gross Sales → Returns & Discounts → Net Revenue"
          height={300}
          option={{
            tooltip: { trigger: 'axis' },
            grid: { top: 20, left: 52, right: 16, bottom: 32 },
            xAxis: { type: 'category', data: ['Gross Sales', 'Returns', 'Trade Disc', 'Promo Disc', 'Rebates', 'Net Revenue'], axisLabel: { fontSize: 10 } },
            yAxis: { type: 'value' },
            series: [
              {
                type: 'bar',
                data: [
                  { value: toVal(commercialStats.gross), itemStyle: { color: '#2563EB' } },
                  { value: toVal(commercialStats.returns), itemStyle: { color: '#DC2626' } },
                  { value: toVal(commercialStats.stdDisc), itemStyle: { color: '#B45309' } },
                  { value: toVal(commercialStats.promoDisc), itemStyle: { color: '#DC2626' } },
                  { value: toVal(commercialStats.rebates), itemStyle: { color: '#B45309' } },
                  { value: toVal(commercialStats.net), itemStyle: { color: '#15803D' } },
                ],
              },
            ],
          }}
        />
      </div>

      {/* Category Profitability & Customer Profitability Scatter */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EChartBox
          title="Product Category Revenue & Margin %"
          subtitle="Net Revenue vs Gross Margin % & Contribution Margin %"
          height={290}
          option={{
            tooltip: { trigger: 'axis' },
            legend: { bottom: 0, textStyle: { fontSize: 11 } },
            grid: { top: 20, left: 48, right: 48, bottom: 40 },
            xAxis: { type: 'category', data: commercialStats.categories.map((c) => c.category.split(' ')[0]) },
            yAxis: [
              { type: 'value', name: displayUnit.toUpperCase() },
              { type: 'value', name: 'Margin %', axisLabel: { formatter: '{value}%' } },
            ],
            series: [
              { name: 'Net Revenue', type: 'bar', data: commercialStats.categories.map((c) => toVal(c.net)), itemStyle: { color: '#2563EB' } },
              { name: 'Gross Margin %', type: 'line', yAxisIndex: 1, data: commercialStats.categories.map((c) => Number(c.gmPct.toFixed(1))), itemStyle: { color: '#15803D' } },
              { name: 'Contribution %', type: 'line', yAxisIndex: 1, data: commercialStats.categories.map((c) => Number(c.cmPct.toFixed(1))), itemStyle: { color: '#7C3AED' } },
            ],
          }}
        />

        <EChartBox
          title="Customer Profitability Matrix (Contribution Margin % vs Net Revenue)"
          subtitle="Note: Contribution = Net Revenue - COGS - Distribution (not Net Profit)"
          height={290}
          option={{
            tooltip: { trigger: 'item' },
            grid: { top: 20, left: 48, right: 20, bottom: 36 },
            xAxis: { type: 'value', name: `Net Rev (${displayUnit})` },
            yAxis: { type: 'value', name: 'CM %', axisLabel: { formatter: '{value}%' } },
            series: [
              {
                type: 'scatter',
                symbolSize: (val: number[]) => Math.max(10, Math.min(34, Math.sqrt(Math.abs(val[2])) * 3)),
                data: customerRows.map((c) => ({
                  name: c.name,
                  value: [toVal(c.net), Number(c.cmPct.toFixed(1)), toVal(c.contribution)],
                  itemStyle: { color: c.cmPct < 36 ? '#DC2626' : '#2563EB', opacity: 0.8 },
                })),
              },
            ],
          }}
        />
      </div>

      {/* Channel Performance & Top/Bottom SKUs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Sales Channel Performance</h3>
          <table className="w-full text-xs text-right tabular-nums">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-2.5 py-2 text-left">Channel</th>
                <th className="px-2.5 py-2">Net Revenue</th>
                <th className="px-2.5 py-2">Contribution Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {channelRows.map((ch) => (
                <tr key={ch.channel}>
                  <td className="px-2.5 py-2 text-left font-medium">{ch.channel}</td>
                  <td className="px-2.5 py-2">{formatMoney(ch.net, currency, displayUnit, displayFxRate)}</td>
                  <td className="px-2.5 py-2 font-semibold">{formatPercent(ch.cmPct, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Top &amp; Bottom Margin SKUs</h3>
          <table className="w-full text-xs text-right tabular-nums">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-2.5 py-2 text-left">SKU</th>
                <th className="px-2.5 py-2 text-left">Category</th>
                <th className="px-2.5 py-2">Net Revenue</th>
                <th className="px-2.5 py-2">GM %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...commercialStats.products.slice(0, 4), ...commercialStats.products.slice(-4)].map((p) => (
                <tr key={p.name}>
                  <td className="px-2.5 py-2 text-left font-medium">{p.name}</td>
                  <td className="px-2.5 py-2 text-left text-slate-500">{p.category}</td>
                  <td className="px-2.5 py-2">{formatMoney(p.net, currency, displayUnit, displayFxRate)}</td>
                  <td className={`px-2.5 py-2 font-semibold ${p.gmPct < 41 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {formatPercent(p.gmPct, 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
