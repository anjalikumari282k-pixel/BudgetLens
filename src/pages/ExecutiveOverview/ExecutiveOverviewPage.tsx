import React, { useMemo, useState } from 'react';
import * as echarts from 'echarts';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Compass, ExternalLink, Layers, X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { KpiCard } from '../../components/kpis/KpiCard';
import { EChartBox } from '../../components/charts/EChartBox';
import { aggregatePnl, CUTOFF_PERIOD } from '../../features/financial-engine/pnl';
import {
  computeLatestEstimate,
  computeMarginBps,
  computeVariance,
} from '../../features/financial-engine/variance';
import { generateDeterministicInsights } from '../../features/commentary/insightEngine';
import { formatBps, formatMoney, formatPercent } from '../../utils/formatters';

export const ExecutiveOverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { dimensions, financials, salesByProduct, setFilter, setTour } = useAppStore();
  const {
    activePeriodSet,
    budgetFxMap,
    displayFxRate,
    actualPnl,
    budgetPnl,
    priorYearPnl,
    comparisonPnl,
    comparisonLabel,
    currency,
    displayUnit,
    selectedPeriod,
    horizon,
    marketId,
    useConstantCurrency,
  } = useFilteredFinancials();

  const [selectedKpiDetail, setSelectedKpiDetail] = useState<string | null>(null);
  const [showOverviewBanner, setShowOverviewBanner] = useState(true);
  const selectedYear = selectedPeriod.slice(0, 4);

  // Monthly series for full year (Jan..Dec of selectedYear)
  const monthlySeries = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => `${selectedYear}-${String(i + 1).padStart(2, '0')}`);
    return months.map((m) => {
      const pyM = `${Number(selectedYear) - 1}-${m.slice(5, 7)}`;
      const isForecast = m > CUTOFF_PERIOD;
      const act = aggregatePnl(
        financials,
        new Set([m]),
        [isForecast ? 'FCST' : 'ACT'],
        marketId,
        'ALL',
        useConstantCurrency,
        budgetFxMap
      );
      const bud = aggregatePnl(financials, new Set([m]), ['BUD'], marketId, 'ALL', false);
      const py = aggregatePnl(
        financials,
        new Set([pyM]),
        ['ACT'],
        marketId,
        'ALL',
        useConstantCurrency,
        budgetFxMap
      );
      return { period: m, isForecast, act, bud, py };
    });
  }, [financials, selectedYear, marketId, useConstantCurrency, budgetFxMap]);

  // Full-Year Outlook
  const fullYearMetrics = useMemo(() => {
    const ytdClosed = aggregatePnl(
      financials,
      new Set(Array.from({ length: 9 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)),
      ['ACT'],
      marketId,
      'ALL',
      useConstantCurrency,
      budgetFxMap
    );
    const remFcst = aggregatePnl(
      financials,
      new Set(['2026-10', '2026-11', '2026-12']),
      ['FCST'],
      marketId,
      'ALL',
      useConstantCurrency,
      budgetFxMap
    );
    const fyBud = aggregatePnl(
      financials,
      new Set(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)),
      ['BUD'],
      marketId,
      'ALL',
      false
    );
    const revLe = computeLatestEstimate(ytdClosed.netRevenue, remFcst.netRevenue, fyBud.netRevenue);
    const ebitdaLe = computeLatestEstimate(ytdClosed.ebitda, remFcst.ebitda, fyBud.ebitda);
    return { ytdClosed, remFcst, fyBud, revLe, ebitdaLe };
  }, [financials, marketId, useConstantCurrency, budgetFxMap]);

  // Regional matrix
  const marketRows = useMemo(() => {
    return dimensions.dim_market.map((m) => {
      const act = aggregatePnl(financials, activePeriodSet, ['ACT', 'FCST'], m.market_id, 'ALL', useConstantCurrency, budgetFxMap);
      const bud = aggregatePnl(financials, activePeriodSet, ['BUD'], m.market_id, 'ALL', false);
      const revVarPct = bud.netRevenue > 0 ? ((act.netRevenue - bud.netRevenue) / bud.netRevenue) * 100 : null;
      return { ...m, act, bud, revVarPct };
    });
  }, [dimensions.dim_market, financials, activePeriodSet, useConstantCurrency, budgetFxMap]);

  // Insights
  const insights = useMemo(
    () =>
      generateDeterministicInsights({
        actualPnl,
        budgetPnl,
        priorYearPnl,
        financials,
        salesByProduct,
        accounts: dimensions.dim_account,
        departments: dimensions.dim_department,
        markets: dimensions.dim_market,
        products: dimensions.dim_product,
        periodSet: activePeriodSet,
        periodLabel: `${selectedPeriod} (${horizon})`,
        currency,
        unit: displayUnit,
        fxRate: displayFxRate,
      }),
    [actualPnl, budgetPnl, priorYearPnl, financials, salesByProduct, dimensions, activePeriodSet, selectedPeriod, horizon, currency, displayUnit, displayFxRate]
  );

  // KPI calculations
  const revVar = computeVariance(actualPnl.netRevenue, comparisonPnl.netRevenue, 'Higher');
  const gmBps = computeMarginBps(actualPnl.grossMarginPct, comparisonPnl.grossMarginPct);
  const ebitdaVar = computeVariance(actualPnl.ebitda, comparisonPnl.ebitda, 'Higher');
  const ebitdaBps = computeMarginBps(actualPnl.ebitdaMarginPct, comparisonPnl.ebitdaMarginPct);
  const opexVar = computeVariance(actualPnl.totalOpex, comparisonPnl.totalOpex, 'Lower');
  const niVar = computeVariance(actualPnl.netIncome, comparisonPnl.netIncome, 'Higher');

  const scaleDiv = displayUnit === 'crores' ? 1e7 : displayUnit === 'lakhs' ? 1e5 : displayUnit === 'millions' ? 1e6 : displayUnit === 'thousands' ? 1e3 : 1;
  const fxDiv = currency === 'INR' ? 1 : displayFxRate;
  const toChartVal = (inr: number) => Number(((inr / fxDiv) / scaleDiv).toFixed(2));

  // Chart 1: Monthly Revenue vs Budget vs Prior Year
  const revChartOption = useMemo<echarts.EChartsOption>(() => {
    const labels = monthlySeries.map((m) => m.period.slice(5) + (m.isForecast ? ' (E)' : ''));
    const actData = monthlySeries.map((m) => (m.isForecast ? null : toChartVal(m.act.netRevenue)));
    const fcstData = monthlySeries.map((m, idx) =>
      m.isForecast || (idx > 0 && monthlySeries[idx + 1]?.isForecast) ? toChartVal(m.act.netRevenue) : null
    );
    const budData = monthlySeries.map((m) => toChartVal(m.bud.netRevenue));
    const pyData = monthlySeries.map((m) => toChartVal(m.py.netRevenue));

    return {
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, textStyle: { fontSize: 11 } },
      grid: { top: 24, left: 52, right: 16, bottom: 40 },
      xAxis: { type: 'category', data: labels },
      yAxis: { type: 'value', name: displayUnit.toUpperCase() },
      series: [
        { name: 'Actual', type: 'bar', data: actData, itemStyle: { color: '#2563EB', borderRadius: [4, 4, 0, 0] } },
        { name: 'Forecast (LE)', type: 'bar', data: fcstData, itemStyle: { color: '#7C3AED', borderRadius: [4, 4, 0, 0], opacity: 0.85 } },
        { name: 'Budget', type: 'line', data: budData, lineStyle: { color: '#64748B', type: 'dashed', width: 2 }, symbol: 'none' },
        { name: 'Prior Year', type: 'line', data: pyData, lineStyle: { color: '#94A3B8', width: 1.5 }, symbol: 'none' },
      ],
    };
  }, [monthlySeries, displayUnit, currency, displayFxRate]);

  // Chart 2: EBITDA Bridge (Budget -> Actual)
  const ebitdaBridgeOption = useMemo<echarts.EChartsOption>(() => {
    const revDelta = toChartVal(actualPnl.netRevenue - budgetPnl.netRevenue);
    const cogsDelta = toChartVal(-(actualPnl.cogs - budgetPnl.cogs));
    const opexDelta = toChartVal(-(actualPnl.totalOpex - budgetPnl.totalOpex));
    const budEbitda = toChartVal(budgetPnl.ebitda);
    const actEbitda = toChartVal(actualPnl.ebitda);

    const steps = [
      { name: 'Budget EBITDA', val: budEbitda, base: 0, color: '#64748B' },
      { name: 'Net Revenue Δ', val: revDelta, base: revDelta >= 0 ? budEbitda : budEbitda + revDelta, color: revDelta >= 0 ? '#15803D' : '#DC2626' },
      { name: 'COGS Δ', val: cogsDelta, base: cogsDelta >= 0 ? budEbitda + revDelta : budEbitda + revDelta + cogsDelta, color: cogsDelta >= 0 ? '#15803D' : '#DC2626' },
      { name: 'OPEX Δ', val: opexDelta, base: opexDelta >= 0 ? budEbitda + revDelta + cogsDelta : budEbitda + revDelta + cogsDelta + opexDelta, color: opexDelta >= 0 ? '#15803D' : '#DC2626' },
      { name: 'Actual EBITDA', val: actEbitda, base: 0, color: '#2563EB' },
    ];

    return {
      tooltip: { trigger: 'axis' },
      grid: { top: 20, left: 52, right: 16, bottom: 32 },
      xAxis: { type: 'category', data: steps.map((s) => s.name), axisLabel: { fontSize: 10 } },
      yAxis: { type: 'value' },
      series: [
        { type: 'bar', stack: 'bridge', itemStyle: { color: 'transparent' }, data: steps.map((s) => Number(s.base.toFixed(2))) },
        {
          type: 'bar',
          stack: 'bridge',
          data: steps.map((s) => ({ value: Number(Math.abs(s.val).toFixed(2)), itemStyle: { color: s.color, borderRadius: 4 } })),
        },
      ],
    };
  }, [actualPnl, budgetPnl, displayUnit, currency, displayFxRate]);

  // Chart 3: Expense Composition
  const expenseCompOption = useMemo<echarts.EChartsOption>(() => {
    const items = [
      { name: 'Marketing', act: toChartVal(actualPnl.marketingExp), bud: toChartVal(budgetPnl.marketingExp) },
      { name: 'Distribution', act: toChartVal(actualPnl.distributionExp), bud: toChartVal(budgetPnl.distributionExp) },
      { name: 'Employee', act: toChartVal(actualPnl.employeeExp), bud: toChartVal(budgetPnl.employeeExp) },
      { name: 'Selling', act: toChartVal(actualPnl.sellingExp), bud: toChartVal(budgetPnl.sellingExp) },
      { name: 'Technology', act: toChartVal(actualPnl.techExp), bud: toChartVal(budgetPnl.techExp) },
      { name: 'Admin', act: toChartVal(actualPnl.adminExp), bud: toChartVal(budgetPnl.adminExp) },
      { name: 'Other', act: toChartVal(actualPnl.otherOpex), bud: toChartVal(budgetPnl.otherOpex) },
    ].sort((a, b) => a.act - b.act);

    return {
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, textStyle: { fontSize: 11 } },
      grid: { top: 16, left: 88, right: 20, bottom: 36 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: items.map((i) => i.name) },
      series: [
        { name: 'Actual', type: 'bar', data: items.map((i) => i.act), itemStyle: { color: '#2563EB' } },
        { name: 'Budget', type: 'bar', data: items.map((i) => i.bud), itemStyle: { color: '#94A3B8' } },
      ],
    };
  }, [actualPnl, budgetPnl, displayUnit, currency, displayFxRate]);

  // Chart 4: Monthly Profitability Trend
  const marginTrendOption = useMemo<echarts.EChartsOption>(() => ({
    tooltip: { trigger: 'axis', valueFormatter: (v: unknown) => `${Number(v).toFixed(1)}%` },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { top: 20, left: 44, right: 16, bottom: 36 },
    xAxis: { type: 'category', data: monthlySeries.map((m) => m.period.slice(5)) },
    yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
    series: [
      { name: 'Gross Margin %', type: 'line', smooth: true, data: monthlySeries.map((m) => Number((m.act.grossMarginPct ?? 0).toFixed(1))), itemStyle: { color: '#2563EB' } },
      { name: 'EBITDA Margin %', type: 'line', smooth: true, data: monthlySeries.map((m) => Number((m.act.ebitdaMarginPct ?? 0).toFixed(1))), itemStyle: { color: '#15803D' } },
      { name: 'Budget EBITDA %', type: 'line', data: monthlySeries.map((m) => Number((m.bud.ebitdaMarginPct ?? 0).toFixed(1))), lineStyle: { type: 'dashed', color: '#64748B' }, symbol: 'none' },
    ],
  }), [monthlySeries]);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Executive Overview — Aurevia Consumer Products
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Period: <strong>{selectedPeriod}</strong> ({horizon}) · Market:{' '}
            <strong>{marketId === 'ALL' ? 'Consolidated (5 Markets)' : marketId}</strong> · Latest Close:{' '}
            <strong>30 Sep 2026</strong> · Comparison: <strong>vs {comparisonLabel}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowOverviewBanner((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{showOverviewBanner ? 'Hide Platform Brief' : 'Platform Brief'}</span>
            {showOverviewBanner ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            P&amp;L Reconciled to Sub-Ledgers
          </span>
        </div>
      </div>

      {/* Compact 10-Second Recruiter & Architecture Callout (distinct from Data & Methodology) */}
      {showOverviewBanner && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                BudgetLens FP&amp;A Platform
              </span>
              <span className="text-[11px] text-slate-400">·</span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Built by <strong>Anjali Kumari</strong> (Commercial Finance Analyst · CMA USA Candidate)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Interactive FP&amp;A workspace simulating <strong>Aurevia Consumer Products</strong> (5 markets, 24 SKUs, 12 departments) — combining a deterministic Python/DuckDB star schema (122k+ sales rows) with a live TypeScript P&amp;L, PVM bridge, rolling forecast, and Goal Seek engine.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {['Python & DuckDB SQL', 'React & TypeScript', 'PVM & FX Bridge', '6-Method Rolling Forecast', 'Goal Seek Scenarios', '14-Sheet Excel Model'].map((tag) => (
                <span key={tag} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setTour(true, 0)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Compass className="w-3.5 h-3.5" />
              Case Study Tour
            </button>
            <button
              type="button"
              onClick={() => navigate('/methodology')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Architecture &amp; Formulas
            </button>
            <a
              href="https://akbio.anjali-kumari-282k.workers.dev/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Portfolio <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
        <KpiCard
          label="Net Revenue"
          value={formatMoney(actualPnl.netRevenue, currency, displayUnit, displayFxRate)}
          comparisonLabel={comparisonLabel}
          comparisonValue={formatMoney(comparisonPnl.netRevenue, currency, displayUnit, displayFxRate)}
          varianceText={formatPercent(revVar.variancePct, 1, true)}
          favourability={revVar.favourability}
          tooltip="Gross Sales less Returns, Trade Discounts, Promotional Discounts, and Customer Rebates."
          sparkline={monthlySeries.slice(0, 9).map((m) => m.act.netRevenue)}
          onClick={() => setSelectedKpiDetail('Net Revenue')}
        />
        <KpiCard
          label="Gross Profit Margin"
          value={formatPercent(actualPnl.grossMarginPct, 1)}
          comparisonLabel={comparisonLabel}
          comparisonValue={formatPercent(comparisonPnl.grossMarginPct, 1)}
          varianceText={formatBps(gmBps)}
          favourability={(gmBps ?? 0) >= 0 ? 'Favourable' : 'Unfavourable'}
          tooltip="(Net Revenue - Cost of Goods Sold) / Net Revenue × 100."
          sparkline={monthlySeries.slice(0, 9).map((m) => m.act.grossMarginPct ?? 0)}
          onClick={() => setSelectedKpiDetail('Gross Profit Margin')}
        />
        <KpiCard
          label="EBITDA"
          value={formatMoney(actualPnl.ebitda, currency, displayUnit, displayFxRate)}
          comparisonLabel={comparisonLabel}
          comparisonValue={formatMoney(comparisonPnl.ebitda, currency, displayUnit, displayFxRate)}
          varianceText={formatPercent(ebitdaVar.variancePct, 1, true)}
          favourability={ebitdaVar.favourability}
          tooltip="Gross Profit minus Operating Expenses (excluding Depreciation & Amortization)."
          sparkline={monthlySeries.slice(0, 9).map((m) => m.act.ebitda)}
          onClick={() => setSelectedKpiDetail('EBITDA')}
        />
        <KpiCard
          label="EBITDA Margin"
          value={formatPercent(actualPnl.ebitdaMarginPct, 1)}
          comparisonLabel={comparisonLabel}
          comparisonValue={formatPercent(comparisonPnl.ebitdaMarginPct, 1)}
          varianceText={formatBps(ebitdaBps)}
          favourability={(ebitdaBps ?? 0) >= 0 ? 'Favourable' : 'Unfavourable'}
          tooltip="EBITDA / Net Revenue × 100."
          sparkline={monthlySeries.slice(0, 9).map((m) => m.act.ebitdaMarginPct ?? 0)}
          onClick={() => setSelectedKpiDetail('EBITDA Margin')}
        />
        <KpiCard
          label="Operating Expenses"
          value={formatMoney(actualPnl.totalOpex, currency, displayUnit, displayFxRate)}
          comparisonLabel={comparisonLabel}
          comparisonValue={formatMoney(comparisonPnl.totalOpex, currency, displayUnit, displayFxRate)}
          varianceText={formatPercent(opexVar.variancePct, 1, true)}
          favourability={opexVar.favourability}
          tooltip="Total Selling, Marketing, Distribution, Employee, Admin, IT, and Other OPEX (excl. D&A)."
          sparkline={monthlySeries.slice(0, 9).map((m) => m.act.totalOpex)}
          onClick={() => setSelectedKpiDetail('Operating Expenses')}
        />
        <KpiCard
          label="Net Income"
          value={formatMoney(actualPnl.netIncome, currency, displayUnit, displayFxRate)}
          comparisonLabel={comparisonLabel}
          comparisonValue={formatMoney(comparisonPnl.netIncome, currency, displayUnit, displayFxRate)}
          varianceText={formatPercent(niVar.variancePct, 1, true)}
          favourability={niVar.favourability}
          tooltip="Profit Before Tax minus Income Tax Expense."
          sparkline={monthlySeries.slice(0, 9).map((m) => m.act.netIncome)}
          onClick={() => setSelectedKpiDetail('Net Income')}
        />
      </div>

      {selectedKpiDetail && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 p-4 flex items-center justify-between gap-4">
          <div className="text-xs">
            <strong className="text-slate-900 dark:text-white">{selectedKpiDetail} Breakdown:</strong>{' '}
            <span className="text-slate-600 dark:text-slate-300">
              Gross Sales {formatMoney(actualPnl.grossSales, currency, displayUnit, displayFxRate)} → Net Revenue{' '}
              {formatMoney(actualPnl.netRevenue, currency, displayUnit, displayFxRate)} → Gross Profit{' '}
              {formatMoney(actualPnl.grossProfit, currency, displayUnit, displayFxRate)} → EBITDA{' '}
              {formatMoney(actualPnl.ebitda, currency, displayUnit, displayFxRate)} → Net Income{' '}
              {formatMoney(actualPnl.netIncome, currency, displayUnit, displayFxRate)}.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/financial-statements')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Full P&amp;L →
            </button>
            <button type="button" onClick={() => setSelectedKpiDetail(null)} aria-label="Close breakdown">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EChartBox
          title="Monthly Net Revenue vs Budget vs Prior Year"
          subtitle={`Full-year ${selectedYear} (Jan–Sep Actuals, Oct–Dec Forecast LE) · ${currency} (${displayUnit})`}
          option={revChartOption}
          height={300}
          tableData={monthlySeries.map((m) => ({
            Period: m.period + (m.isForecast ? ' (LE)' : ''),
            Actual_or_LE: formatMoney(m.act.netRevenue, currency, displayUnit, displayFxRate),
            Budget: formatMoney(m.bud.netRevenue, currency, displayUnit, displayFxRate),
            Prior_Year: formatMoney(m.py.netRevenue, currency, displayUnit, displayFxRate),
          }))}
        />
        <EChartBox
          title="EBITDA Bridge (Approved Budget to Actual)"
          subtitle={`${selectedPeriod} (${horizon}) · Revenue, COGS & OPEX variance drivers`}
          option={ebitdaBridgeOption}
          height={300}
          tableData={[
            { Step: 'Budget EBITDA', Amount: formatMoney(budgetPnl.ebitda, currency, displayUnit, displayFxRate) },
            { Step: 'Net Revenue Variance', Amount: formatMoney(actualPnl.netRevenue - budgetPnl.netRevenue, currency, displayUnit, displayFxRate) },
            { Step: 'COGS Variance', Amount: formatMoney(-(actualPnl.cogs - budgetPnl.cogs), currency, displayUnit, displayFxRate) },
            { Step: 'OPEX Variance', Amount: formatMoney(-(actualPnl.totalOpex - budgetPnl.totalOpex), currency, displayUnit, displayFxRate) },
            { Step: 'Actual EBITDA', Amount: formatMoney(actualPnl.ebitda, currency, displayUnit, displayFxRate) },
          ]}
        />
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EChartBox
          title="Operating Expense Composition (Actual vs Budget)"
          subtitle={`${selectedPeriod} (${horizon}) · Ranked by actual expenditure`}
          option={expenseCompOption}
          height={290}
        />
        <EChartBox
          title="Monthly Profitability Trend (Gross Margin & EBITDA Margin)"
          subtitle={`Gross Margin % vs EBITDA Margin % vs Budget EBITDA %`}
          option={marginTrendOption}
          height={290}
        />
      </div>

      {/* Regional Performance Matrix & Full-Year Outlook */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Regional Performance Matrix</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Click any market row to filter the dashboard</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2 font-semibold">Market</th>
                  <th className="px-3 py-2 font-semibold text-right">Net Revenue</th>
                  <th className="px-3 py-2 font-semibold text-right">vs Budget</th>
                  <th className="px-3 py-2 font-semibold text-right">Gross Margin</th>
                  <th className="px-3 py-2 font-semibold text-right">EBITDA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {marketRows.map((m) => (
                  <tr
                    key={m.market_id}
                    onClick={() => setFilter({ marketId: marketId === m.market_id ? 'ALL' : m.market_id })}
                    className={`cursor-pointer hover:bg-blue-50/50 dark:hover:bg-slate-800/60 ${
                      marketId === m.market_id ? 'bg-blue-50 dark:bg-blue-950/40' : ''
                    }`}
                  >
                    <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                      {m.market_name} <span className="text-slate-400">({m.local_currency})</span>
                    </td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(m.act.netRevenue, currency, displayUnit, displayFxRate)}</td>
                    <td className={`px-3 py-2.5 text-right font-semibold ${(m.revVarPct ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatPercent(m.revVarPct, 1, true)}
                    </td>
                    <td className="px-3 py-2.5 text-right">{formatPercent(m.act.grossMarginPct, 1)}</td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(m.act.ebitda, currency, displayUnit, displayFxRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Full-Year 2026 Outlook */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">FY 2026 Full-Year Outlook</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">9M Closed Actuals + 3M Latest Estimate</p>
            <div className="mt-4 space-y-3 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Approved FY26 Revenue Budget</span>
                <span className="font-semibold">{formatMoney(fullYearMetrics.fyBud.netRevenue, currency, displayUnit, displayFxRate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">FY26 Revenue Latest Estimate</span>
                <span className="font-semibold text-[#7C3AED]">{formatMoney(fullYearMetrics.revLe.latestEstimate, currency, displayUnit, displayFxRate)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500">Projected Revenue Gap</span>
                <span className={`font-semibold ${fullYearMetrics.revLe.outlookVariance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formatMoney(fullYearMetrics.revLe.outlookVariance, currency, displayUnit, displayFxRate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Approved FY26 EBITDA Budget</span>
                <span className="font-semibold">{formatMoney(fullYearMetrics.fyBud.ebitda, currency, displayUnit, displayFxRate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">FY26 EBITDA Latest Estimate</span>
                <span className="font-semibold text-[#7C3AED]">{formatMoney(fullYearMetrics.ebitdaLe.latestEstimate, currency, displayUnit, displayFxRate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Projected EBITDA Gap</span>
                <span className={`font-semibold ${fullYearMetrics.ebitdaLe.outlookVariance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formatMoney(fullYearMetrics.ebitdaLe.outlookVariance, currency, displayUnit, displayFxRate)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/forecast')}
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Inspect Rolling Forecast <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Management Attention Required */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Management Attention Required</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dynamically ranked by financial materiality (rule-based deterministic analysis)
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/insights')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            View Full Reporting Pack →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {insights.slice(0, 4).map((ins) => (
            <div
              key={ins.id}
              onClick={() => navigate(ins.targetRoute)}
              className="cursor-pointer rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      ins.severity === 'Critical' ? 'text-red-600' : ins.severity === 'High' ? 'text-amber-600' : 'text-blue-600'
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{ins.title}</span>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {ins.severity}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                {ins.supportingMetric}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{ins.evidence}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
