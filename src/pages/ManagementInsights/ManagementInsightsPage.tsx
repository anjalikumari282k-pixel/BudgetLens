import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, Printer, ShieldCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { generateDeterministicInsights } from '../../features/commentary/insightEngine';
import { formatBps, formatMoney, formatPercent } from '../../utils/formatters';
import { computeMarginBps } from '../../features/financial-engine/variance';
import { exportToExcel } from '../../utils/export';

type ReportType = 'MBR' | 'QBR' | 'YTD' | 'FY';

export const ManagementInsightsPage: React.FC = () => {
  const navigate = useNavigate();
  const { dimensions, financials, salesByProduct, businessEvents } = useAppStore();
  const {
    activePeriodSet,
    displayFxRate,
    actualPnl,
    budgetPnl,
    priorYearPnl,
    currency,
    displayUnit,
    selectedPeriod,
    horizon,
    marketId,
  } = useFilteredFinancials();

  const [reportType, setReportType] = useState<ReportType>('YTD');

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

  const gmBps = computeMarginBps(actualPnl.grossMarginPct, budgetPnl.grossMarginPct);
  const ebitdaBps = computeMarginBps(actualPnl.ebitdaMarginPct, budgetPnl.ebitdaMarginPct);

  const handleExportPack = () => {
    exportToExcel(`BudgetLens_Management_Pack_${selectedPeriod}.xlsx`, [
      {
        name: 'Insights',
        rows: insights.map((i) => ({
          Severity: i.severity,
          Title: i.title,
          Supporting_Metric: i.supportingMetric,
          Evidence: i.evidence,
          Possible_Explanation: i.possibleExplanation,
          Recommended_Action: i.recommendedAction,
          Source: i.sourceLabel,
        })),
      },
      {
        name: 'PnL_Summary',
        rows: [
          { Line: 'Net Revenue', Actual: actualPnl.netRevenue, Budget: budgetPnl.netRevenue, Variance: actualPnl.netRevenue - budgetPnl.netRevenue },
          { Line: 'Gross Profit', Actual: actualPnl.grossProfit, Budget: budgetPnl.grossProfit, Variance: actualPnl.grossProfit - budgetPnl.grossProfit },
          { Line: 'Total OPEX', Actual: actualPnl.totalOpex, Budget: budgetPnl.totalOpex, Variance: actualPnl.totalOpex - budgetPnl.totalOpex },
          { Line: 'EBITDA', Actual: actualPnl.ebitda, Budget: budgetPnl.ebitda, Variance: actualPnl.ebitda - budgetPnl.ebitda },
          { Line: 'Net Income', Actual: actualPnl.netIncome, Budget: budgetPnl.netIncome, Variance: actualPnl.netIncome - budgetPnl.netIncome },
        ],
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Management Insights &amp; Automated Reporting Pack
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Deterministic, numerically grounded commentary engine · No paid LLM or API key required
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-medium"
          >
            <option value="MBR">Monthly Business Review (MBR)</option>
            <option value="QBR">Quarterly Business Review (QBR)</option>
            <option value="YTD">YTD Management Review</option>
            <option value="FY">Full-Year Outlook Pack</option>
          </select>
          <button
            type="button"
            onClick={handleExportPack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#10233F] dark:bg-[#2563EB] px-3 py-1.5 font-semibold text-white"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Commentary Source Disclosure */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>
            Commentary Method: <strong>Rule-based financial analysis</strong> (100% computed from underlying star-schema data).
          </span>
        </div>
        <span className="text-slate-400">Optional AI Commentary Adapter: Disabled by default</span>
      </div>

      {/* Ranked Insight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((ins) => (
          <div key={ins.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className={`w-4 h-4 ${ins.severity === 'Critical' ? 'text-red-600' : ins.severity === 'High' ? 'text-amber-600' : 'text-blue-600'}`} />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ins.title}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800">{ins.severity}</span>
              </div>
              <p className="mt-2 text-xs font-semibold text-[#2563EB] tabular-nums">{ins.supportingMetric}</p>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{ins.evidence}</p>
              <p className="mt-1 text-xs text-slate-500 italic">{ins.possibleExplanation}</p>
              <p className="mt-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                <strong>Action:</strong> {ins.recommendedAction}
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>{ins.sourceLabel}</span>
              <button
                type="button"
                onClick={() => navigate(ins.targetRoute)}
                className="inline-flex items-center gap-1 text-[#2563EB] font-semibold hover:underline no-print"
              >
                Investigate <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Printable 10-Section Management Reporting Pack */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5 text-xs leading-relaxed">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-wrap justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Aurevia Consumer Products — {reportType} Management Reporting Pack
            </h2>
            <p className="text-slate-500">
              Period: {selectedPeriod} ({horizon}) · Market: {marketId === 'ALL' ? 'Consolidated' : marketId} · Currency: {currency} ({displayUnit})
            </p>
          </div>
          <div className="text-right text-slate-400">
            <div>Generated: {new Date().toISOString().slice(0, 10)}</div>
            <div>Synthetic portfolio demonstration data</div>
          </div>
        </div>

        <section>
          <h3 className="font-bold text-sm mb-1">1. Executive Summary &amp; 2. Financial Highlights</h3>
          <p className="text-slate-600 dark:text-slate-300 tabular-nums">
            For {selectedPeriod} ({horizon}), consolidated Net Revenue reached{' '}
            <strong>{formatMoney(actualPnl.netRevenue, currency, displayUnit, displayFxRate)}</strong> against a budget of{' '}
            <strong>{formatMoney(budgetPnl.netRevenue, currency, displayUnit, displayFxRate)}</strong>. Gross Margin was{' '}
            <strong>{formatPercent(actualPnl.grossMarginPct, 1)}</strong> ({formatBps(gmBps)} vs budget), and EBITDA closed at{' '}
            <strong>{formatMoney(actualPnl.ebitda, currency, displayUnit, displayFxRate)}</strong> (
            {formatPercent(actualPnl.ebitdaMarginPct, 1)} margin, {formatBps(ebitdaBps)} vs budget). Net Income closed at{' '}
            <strong>{formatMoney(actualPnl.netIncome, currency, displayUnit, displayFxRate)}</strong>.
          </p>
        </section>

        <section>
          <h3 className="font-bold text-sm mb-2">3. Management P&amp;L Summary</h3>
          <table className="w-full text-xs text-right tabular-nums border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-2 py-1.5 text-left">Line Item</th>
                <th className="px-2 py-1.5">Actual</th>
                <th className="px-2 py-1.5">Budget</th>
                <th className="px-2 py-1.5">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                ['Net Revenue', actualPnl.netRevenue, budgetPnl.netRevenue],
                ['Cost of Goods Sold', actualPnl.cogs, budgetPnl.cogs],
                ['Gross Profit', actualPnl.grossProfit, budgetPnl.grossProfit],
                ['Operating Expenses (excl. D&A)', actualPnl.totalOpex, budgetPnl.totalOpex],
                ['EBITDA', actualPnl.ebitda, budgetPnl.ebitda],
                ['Net Income', actualPnl.netIncome, budgetPnl.netIncome],
              ].map(([lbl, a, b]) => (
                <tr key={String(lbl)}>
                  <td className="px-2 py-1.5 text-left font-medium">{lbl}</td>
                  <td className="px-2 py-1.5">{formatMoney(Number(a), currency, displayUnit, displayFxRate)}</td>
                  <td className="px-2 py-1.5">{formatMoney(Number(b), currency, displayUnit, displayFxRate)}</td>
                  <td className="px-2 py-1.5">{formatMoney(Number(a) - Number(b), currency, displayUnit, displayFxRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="font-bold text-sm mb-1">4–7. Revenue, Margin, Expense &amp; Material Drivers</h3>
            <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
              {insights.slice(0, 4).map((i) => (
                <li key={i.id}><strong>{i.title}:</strong> {i.supportingMetric}. {i.evidence}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-1">8–10. Outlook, Risks &amp; Recommended Actions</h3>
            <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
              {businessEvents.slice(0, 4).map((e) => (
                <li key={e.event_id}><strong>{e.event_type}:</strong> {e.event_description}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
