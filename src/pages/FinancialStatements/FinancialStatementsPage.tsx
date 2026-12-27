import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, FileSpreadsheet, Printer, X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { aggregatePnl } from '../../features/financial-engine/pnl';
import { PnlSummary } from '../../types/financial';
import { formatMoney, formatPercent } from '../../utils/formatters';
import { exportToCsv, exportToExcel } from '../../utils/export';
import { EChartBox } from '../../components/charts/EChartBox';

type ColumnGroup = 'month' | 'ytd' | 'outlook' | 'all';

interface PnlRowDef {
  id: string;
  label: string;
  accountId?: string;
  key: keyof PnlSummary;
  isSubtotal?: boolean;
  isDeduction?: boolean;
  parentId?: string;
  favourableDirection: 'Higher' | 'Lower';
  methodology: string;
}

const PNL_ROWS: PnlRowDef[] = [
  { id: 'grossSales', label: 'Gross Sales', accountId: 'ACC-4010', key: 'grossSales', favourableDirection: 'Higher', methodology: 'Quantity × Gross Unit Price across all markets & channels.' },
  { id: 'deductions', label: 'Less: Sales Deductions & Rebates', key: 'totalDeductions', isSubtotal: true, isDeduction: true, favourableDirection: 'Lower', methodology: 'Sum of Sales Returns, Trade Discounts, Promotional Discounts, and Customer Rebates.' },
  { id: 'salesReturns', label: 'Sales Returns', accountId: 'ACC-4110', key: 'salesReturns', parentId: 'deductions', isDeduction: true, favourableDirection: 'Lower', methodology: 'Damaged, expired, or returned goods credited to customers.' },
  { id: 'tradeDiscounts', label: 'Trade Discounts', accountId: 'ACC-4120', key: 'tradeDiscounts', parentId: 'deductions', isDeduction: true, favourableDirection: 'Lower', methodology: 'Standard on-invoice channel margin discounts.' },
  { id: 'promoDiscounts', label: 'Promotional Discounts', accountId: 'ACC-4130', key: 'promoDiscounts', parentId: 'deductions', isDeduction: true, favourableDirection: 'Lower', methodology: 'Temporary price-offs & co-op promotional allowances.' },
  { id: 'customerRebates', label: 'Customer Rebates', accountId: 'ACC-4140', key: 'customerRebates', parentId: 'deductions', isDeduction: true, favourableDirection: 'Lower', methodology: 'Volume-linked retrospective key account rebates.' },
  { id: 'netRevenue', label: 'Net Revenue', key: 'netRevenue', isSubtotal: true, favourableDirection: 'Higher', methodology: 'Gross Sales minus Returns, Trade Discounts, Promotional Discounts, and Rebates.' },
  { id: 'cogs', label: 'Less: Cost of Goods Sold', accountId: 'ACC-5010', key: 'cogs', isDeduction: true, favourableDirection: 'Lower', methodology: 'Raw materials, packaging, direct manufacturing labour, and plant overhead.' },
  { id: 'grossProfit', label: 'Gross Profit', key: 'grossProfit', isSubtotal: true, favourableDirection: 'Higher', methodology: 'Net Revenue minus Cost of Goods Sold.' },
  { id: 'totalOpex', label: 'Less: Operating Expenses (excl. D&A)', key: 'totalOpex', isSubtotal: true, isDeduction: true, favourableDirection: 'Lower', methodology: 'Sum of Selling, Marketing, Distribution, Employee, Admin, IT, and Other OPEX.' },
  { id: 'sellingExp', label: 'Selling Expenses', accountId: 'ACC-6100', key: 'sellingExp', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Field sales operations, commissions, and trade execution.' },
  { id: 'marketingExp', label: 'Marketing Expenses', accountId: 'ACC-6200', key: 'marketingExp', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Brand advertising, media, and consumer sampling.' },
  { id: 'distributionExp', label: 'Distribution Expenses', accountId: 'ACC-6300', key: 'distributionExp', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Primary/secondary freight, cold chain, and warehousing.' },
  { id: 'employeeExp', label: 'Employee Expenses', accountId: 'ACC-6400', key: 'employeeExp', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Non-manufacturing salaries, payroll taxes, and benefits (reconciled to fact_headcount).' },
  { id: 'adminExp', label: 'Administrative Expenses', accountId: 'ACC-6500', key: 'adminExp', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Facilities, travel, corporate office, and insurance.' },
  { id: 'techExp', label: 'Technology Expenses', accountId: 'ACC-6600', key: 'techExp', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Cloud infrastructure, ERP licenses, and cybersecurity.' },
  { id: 'otherOpex', label: 'Other Operating Expenses', accountId: 'ACC-6700', key: 'otherOpex', parentId: 'totalOpex', isDeduction: true, favourableDirection: 'Lower', methodology: 'Legal, audit, compliance, and miscellaneous operating costs.' },
  { id: 'ebitda', label: 'EBITDA', key: 'ebitda', isSubtotal: true, favourableDirection: 'Higher', methodology: 'Gross Profit minus Operating Expenses (excluding D&A).' },
  { id: 'da', label: 'Less: Depreciation & Amortization', accountId: 'ACC-7010', key: 'da', isDeduction: true, favourableDirection: 'Lower', methodology: 'Straight-line depreciation from fact_capex asset register.' },
  { id: 'ebit', label: 'EBIT (Operating Profit)', key: 'ebit', isSubtotal: true, favourableDirection: 'Higher', methodology: 'EBITDA minus Depreciation & Amortization.' },
  { id: 'nonOpIncome', label: 'Add: Other Non-Operating Income', accountId: 'ACC-8010', key: 'nonOpIncome', favourableDirection: 'Higher', methodology: 'Interest income and treasury gains.' },
  { id: 'financeCosts', label: 'Less: Finance Costs', accountId: 'ACC-8110', key: 'financeCosts', isDeduction: true, favourableDirection: 'Lower', methodology: 'Working capital facility interest and bank charges.' },
  { id: 'pbt', label: 'Profit Before Tax', key: 'pbt', isSubtotal: true, favourableDirection: 'Higher', methodology: 'EBIT + Non-Operating Income - Finance Costs.' },
  { id: 'taxExpense', label: 'Less: Income Tax Expense', accountId: 'ACC-9010', key: 'taxExpense', isDeduction: true, favourableDirection: 'Lower', methodology: 'Blended corporate tax provision (~25.2% effective rate).' },
  { id: 'netIncome', label: 'Net Income', key: 'netIncome', isSubtotal: true, favourableDirection: 'Higher', methodology: 'Profit Before Tax minus Income Tax Expense.' },
];

export const FinancialStatementsPage: React.FC = () => {
  const { financials, dimensions } = useAppStore();
  const {
    budgetFxMap,
    displayFxRate,
    currency,
    displayUnit,
    selectedPeriod,
    marketId,
    useConstantCurrency,
  } = useFilteredFinancials();

  const [colGroup, setColGroup] = useState<ColumnGroup>('ytd');
  const [commonSize, setCommonSize] = useState(false);
  const [monthlyMode, setMonthlyMode] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ deductions: true, totalOpex: true });
  const [drillRow, setDrillRow] = useState<PnlRowDef | null>(null);

  const yr = selectedPeriod.slice(0, 4);
  const moNum = Number(selectedPeriod.slice(5, 7));

  const pnlData = useMemo(() => {
    const mSet = new Set([selectedPeriod]);
    const pyMSet = new Set([`${Number(yr) - 1}-${selectedPeriod.slice(5, 7)}`]);
    const ytdSet = new Set(Array.from({ length: moNum }, (_, i) => `${yr}-${String(i + 1).padStart(2, '0')}`));
    const pyYtdSet = new Set(Array.from({ length: moNum }, (_, i) => `${Number(yr) - 1}-${String(i + 1).padStart(2, '0')}`));
    const fySet = new Set(Array.from({ length: 12 }, (_, i) => `${yr}-${String(i + 1).padStart(2, '0')}`));

    return {
      cmAct: aggregatePnl(financials, mSet, ['ACT', 'FCST'], marketId, 'ALL', useConstantCurrency, budgetFxMap),
      cmBud: aggregatePnl(financials, mSet, ['BUD'], marketId, 'ALL', false),
      cmPy: aggregatePnl(financials, pyMSet, ['ACT'], marketId, 'ALL', useConstantCurrency, budgetFxMap),
      ytdAct: aggregatePnl(financials, ytdSet, ['ACT', 'FCST'], marketId, 'ALL', useConstantCurrency, budgetFxMap),
      ytdBud: aggregatePnl(financials, ytdSet, ['BUD'], marketId, 'ALL', false),
      ytdPy: aggregatePnl(financials, pyYtdSet, ['ACT'], marketId, 'ALL', useConstantCurrency, budgetFxMap),
      fyBud: aggregatePnl(financials, fySet, ['BUD'], marketId, 'ALL', false),
      fyLe: aggregatePnl(financials, fySet, ['ACT', 'FCST'], marketId, 'ALL', useConstantCurrency, budgetFxMap),
    };
  }, [financials, selectedPeriod, yr, moNum, marketId, useConstantCurrency, budgetFxMap]);

  const monthsOfYear = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const p = `${yr}-${String(i + 1).padStart(2, '0')}`;
        return {
          period: p,
          pnl: aggregatePnl(financials, new Set([p]), ['ACT', 'FCST'], marketId, 'ALL', useConstantCurrency, budgetFxMap),
        };
      }),
    [financials, yr, marketId, useConstantCurrency, budgetFxMap]
  );

  const fmtVal = (val: number, baseRev: number) => {
    if (commonSize) {
      return baseRev !== 0 ? formatPercent((val / baseRev) * 100, 1) : 'N/M';
    }
    return formatMoney(val, currency, displayUnit, displayFxRate);
  };

  const fmtPct = (a: number, b: number) => {
    if (Math.abs(b) < 1e-6) return 'N/M';
    return formatPercent(((a - b) / Math.abs(b)) * 100, 1, true);
  };

  const visibleRows = PNL_ROWS.filter((r) => !r.parentId || expanded[r.parentId]);

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows = PNL_ROWS.map((r) => ({
      Line_Item: r.label,
      CM_Actual: pnlData.cmAct[r.key] ?? 0,
      CM_Budget: pnlData.cmBud[r.key] ?? 0,
      YTD_Actual: pnlData.ytdAct[r.key] ?? 0,
      YTD_Budget: pnlData.ytdBud[r.key] ?? 0,
      YTD_Prior_Year: pnlData.ytdPy[r.key] ?? 0,
      FY_Budget: pnlData.fyBud[r.key] ?? 0,
      FY_Latest_Estimate: pnlData.fyLe[r.key] ?? 0,
    }));
    if (type === 'csv') exportToCsv(`budgetlens_pnl_${selectedPeriod}.csv`, rows);
    else exportToExcel(`budgetlens_pnl_${selectedPeriod}.xlsx`, [{ name: 'Management_PnL', rows }]);
  };

  // Drill-down breakdowns
  const drillBreakdown = useMemo(() => {
    if (!drillRow || !drillRow.accountId) return null;
    const accId = drillRow.accountId;
    const ytdSet = new Set(Array.from({ length: moNum }, (_, i) => `${yr}-${String(i + 1).padStart(2, '0')}`));
    const deptMap = new Map(dimensions.dim_department.map((d) => [d.department_id, d.department_name]));
    const mktMap = new Map(dimensions.dim_market.map((m) => [m.market_id, m.market_name]));

    const byDept = new Map<string, { act: number; bud: number }>();
    const byMkt = new Map<string, { act: number; bud: number }>();

    for (const r of financials) {
      if (r.account_id !== accId || !ytdSet.has(r.period)) continue;
      if (marketId !== 'ALL' && r.market_id !== marketId) continue;
      const dName = deptMap.get(r.department_id) ?? r.department_id;
      const mName = mktMap.get(r.market_id) ?? r.market_id;
      const dCur = byDept.get(dName) ?? { act: 0, bud: 0 };
      const mCur = byMkt.get(mName) ?? { act: 0, bud: 0 };
      if (r.scenario_id === 'ACT' || r.scenario_id === 'FCST') {
        dCur.act += r.amount_inr;
        mCur.act += r.amount_inr;
      } else if (r.scenario_id === 'BUD') {
        dCur.bud += r.amount_inr;
        mCur.bud += r.amount_inr;
      }
      byDept.set(dName, dCur);
      byMkt.set(mName, mCur);
    }

    return {
      depts: Array.from(byDept.entries()).map(([name, v]) => ({ name, ...v })),
      mkts: Array.from(byMkt.entries()).map(([name, v]) => ({ name, ...v })),
    };
  }, [drillRow, financials, dimensions, moNum, yr, marketId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Management Income Statement (P&amp;L)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any line item to inspect methodology, monthly trend, department &amp; market breakdown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs no-print">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            {([
              ['month', 'Month'],
              ['ytd', 'YTD & YoY'],
              ['outlook', 'FY Outlook'],
              ['all', 'All Columns'],
            ] as const).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => { setColGroup(k); setMonthlyMode(false); }}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  !monthlyMode && colGroup === k ? 'bg-[#10233F] text-white dark:bg-[#2563EB]' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMonthlyMode((v) => !v)}
              className={`px-2.5 py-1 rounded-md font-medium ${
                monthlyMode ? 'bg-[#10233F] text-white dark:bg-[#2563EB]' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly Trend
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCommonSize((v) => !v)}
            className={`rounded-lg border px-2.5 py-1.5 font-medium ${
              commonSize ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            {commonSize ? 'Common-Size (% Rev)' : 'Currency View'}
          </button>

          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className={`${drillRow ? 'lg:col-span-2' : 'lg:col-span-3'} rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-x-auto`}>
          {monthlyMode ? (
            <table className="w-full text-xs text-right border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-800 text-left px-3 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700 min-w-[220px]">
                    Financial Line Item
                  </th>
                  {monthsOfYear.map((m) => (
                    <th key={m.period} className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                      {m.period}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {visibleRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setDrillRow(row)}
                    className={`cursor-pointer hover:bg-blue-50/40 dark:hover:bg-slate-800/60 ${
                      row.isSubtotal ? 'bg-slate-50/70 dark:bg-slate-800/40 font-semibold' : ''
                    }`}
                  >
                    <td className={`sticky left-0 bg-white dark:bg-slate-900 text-left px-3 py-2 ${row.parentId ? 'pl-7 text-slate-600 dark:text-slate-400' : ''}`}>
                      {row.label}
                    </td>
                    {monthsOfYear.map((m) => (
                      <td key={m.period} className="px-2.5 py-2 whitespace-nowrap">
                        {fmtVal(Number(m.pnl[row.key] ?? 0), m.pnl.netRevenue)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs text-right border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-800 text-left px-3 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700 min-w-[230px]">
                    Financial Line Item
                  </th>
                  {(colGroup === 'month' || colGroup === 'all') && (
                    <>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">CM Actual</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">CM Budget</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">CM Var</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">CM Var %</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">CM PY</th>
                    </>
                  )}
                  {(colGroup === 'ytd' || colGroup === 'all') && (
                    <>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">YTD Actual</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">YTD Budget</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">YTD Var</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">YTD PY</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">YoY %</th>
                    </>
                  )}
                  {(colGroup === 'outlook' || colGroup === 'all') && (
                    <>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">FY Budget</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">Latest Est.</th>
                      <th className="px-2.5 py-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">Outlook Var</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {visibleRows.map((row) => {
                  const hasChildren = row.id === 'deductions' || row.id === 'totalOpex';
                  const cmA = Number(pnlData.cmAct[row.key] ?? 0);
                  const cmB = Number(pnlData.cmBud[row.key] ?? 0);
                  const cmP = Number(pnlData.cmPy[row.key] ?? 0);
                  const ytdA = Number(pnlData.ytdAct[row.key] ?? 0);
                  const ytdB = Number(pnlData.ytdBud[row.key] ?? 0);
                  const ytdP = Number(pnlData.ytdPy[row.key] ?? 0);
                  const fyB = Number(pnlData.fyBud[row.key] ?? 0);
                  const fyL = Number(pnlData.fyLe[row.key] ?? 0);

                  const varColor = (v: number) => {
                    if (Math.abs(v) < 1) return 'text-slate-500';
                    const fav = row.favourableDirection === 'Higher' ? v > 0 : v < 0;
                    return fav ? 'text-emerald-600' : 'text-red-600';
                  };

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setDrillRow(row)}
                      className={`cursor-pointer hover:bg-blue-50/40 dark:hover:bg-slate-800/60 ${
                        row.isSubtotal ? 'bg-slate-50/70 dark:bg-slate-800/40 font-semibold' : ''
                      }`}
                    >
                      <td className={`sticky left-0 bg-white dark:bg-slate-900 text-left px-3 py-2 ${row.parentId ? 'pl-8 text-slate-600 dark:text-slate-400' : ''}`}>
                        <div className="flex items-center gap-1.5">
                          {hasChildren && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpanded((ex) => ({ ...ex, [row.id]: !ex[row.id] }));
                              }}
                              aria-label={`Toggle ${row.label}`}
                              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                            >
                              {expanded[row.id] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          <span>{row.label}</span>
                        </div>
                      </td>

                      {(colGroup === 'month' || colGroup === 'all') && (
                        <>
                          <td className="px-2.5 py-2">{fmtVal(cmA, pnlData.cmAct.netRevenue)}</td>
                          <td className="px-2.5 py-2">{fmtVal(cmB, pnlData.cmBud.netRevenue)}</td>
                          <td className={`px-2.5 py-2 ${varColor(cmA - cmB)}`}>{formatMoney(cmA - cmB, currency, displayUnit, displayFxRate)}</td>
                          <td className={`px-2.5 py-2 ${varColor(cmA - cmB)}`}>{fmtPct(cmA, cmB)}</td>
                          <td className="px-2.5 py-2">{fmtVal(cmP, pnlData.cmPy.netRevenue)}</td>
                        </>
                      )}

                      {(colGroup === 'ytd' || colGroup === 'all') && (
                        <>
                          <td className="px-2.5 py-2">{fmtVal(ytdA, pnlData.ytdAct.netRevenue)}</td>
                          <td className="px-2.5 py-2">{fmtVal(ytdB, pnlData.ytdBud.netRevenue)}</td>
                          <td className={`px-2.5 py-2 ${varColor(ytdA - ytdB)}`}>{formatMoney(ytdA - ytdB, currency, displayUnit, displayFxRate)}</td>
                          <td className="px-2.5 py-2">{fmtVal(ytdP, pnlData.ytdPy.netRevenue)}</td>
                          <td className={`px-2.5 py-2 ${varColor(ytdA - ytdP)}`}>{fmtPct(ytdA, ytdP)}</td>
                        </>
                      )}

                      {(colGroup === 'outlook' || colGroup === 'all') && (
                        <>
                          <td className="px-2.5 py-2">{fmtVal(fyB, pnlData.fyBud.netRevenue)}</td>
                          <td className="px-2.5 py-2 text-[#7C3AED]">{fmtVal(fyL, pnlData.fyLe.netRevenue)}</td>
                          <td className={`px-2.5 py-2 ${varColor(fyL - fyB)}`}>{formatMoney(fyL - fyB, currency, displayUnit, displayFxRate)}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Account Drill-Down Side Panel */}
        {drillRow && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  Account Drill-Down
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{drillRow.label}</h3>
              </div>
              <button type="button" onClick={() => setDrillRow(null)} aria-label="Close drill-down">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-lg p-3">
              <strong className="block text-slate-800 dark:text-slate-200 mb-1">Calculation Methodology</strong>
              {drillRow.methodology}
            </div>

            <EChartBox
              title="Monthly Trend"
              height={180}
              option={{
                tooltip: { trigger: 'axis' },
                grid: { top: 10, left: 42, right: 10, bottom: 24 },
                xAxis: { type: 'category', data: monthsOfYear.map((m) => m.period.slice(5)) },
                yAxis: { type: 'value', axisLabel: { fontSize: 10 } },
                series: [
                  {
                    type: 'line',
                    smooth: true,
                    data: monthsOfYear.map((m) => Number(((Number(m.pnl[drillRow.key] ?? 0) / (currency === 'INR' ? 1 : displayFxRate)) / 1e7).toFixed(2))),
                    itemStyle: { color: '#2563EB' },
                  },
                ],
              }}
            />

            {drillBreakdown && (
              <div className="space-y-3 text-xs">
                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">YTD Market Breakdown</h4>
                  <div className="space-y-1 tabular-nums">
                    {drillBreakdown.mkts.map((m) => (
                      <div key={m.name} className="flex justify-between">
                        <span className="text-slate-500">{m.name}</span>
                        <span className="font-medium">{formatMoney(m.act, currency, displayUnit, displayFxRate)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">YTD Department Breakdown</h4>
                  <div className="space-y-1 tabular-nums">
                    {drillBreakdown.depts.map((d) => (
                      <div key={d.name} className="flex justify-between">
                        <span className="text-slate-500">{d.name}</span>
                        <span className="font-medium">{formatMoney(d.act, currency, displayUnit, displayFxRate)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
