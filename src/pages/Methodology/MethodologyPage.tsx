import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  XCircle,
  Download,
  Search,
  Upload,
  RotateCcw,
  ExternalLink,
  Database,
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { CurrencyCode, FinancialRecord } from '../../types/financial';
import { exportToCsv } from '../../utils/export';
import { ArchitectureDiagrams } from './ArchitectureDiagrams';

const FORMULAS = [
  {
    name: 'Net Revenue',
    meaning: 'Top-line realized revenue after all customer deductions.',
    formula: 'Gross Sales - Sales Returns - Trade Discounts - Promotional Discounts - Customer Rebates',
    sources: 'fact_sales, fact_financials',
    limitation: 'Accrued rebates are estimated at period close and trued up on claim settlement.',
  },
  {
    name: 'Gross Margin %',
    meaning: 'Percentage of Net Revenue retained after direct manufacturing costs (COGS).',
    formula: '(Net Revenue - COGS) / Net Revenue × 100',
    sources: 'fact_financials, dim_account',
    limitation: 'Excludes outbound distribution/freight (classified under Supply Chain OPEX).',
  },
  {
    name: 'EBITDA & EBITDA Margin %',
    meaning: 'Operating cash profitability before Depreciation, Amortization, Interest, and Tax.',
    formula: 'Gross Profit - Operating Expenses (excl. D&A); Margin = EBITDA / Net Revenue × 100',
    sources: 'fact_financials',
    limitation: 'Not a statutory cash flow measure; ignores working capital timing.',
  },
  {
    name: 'Latest Estimate (LE)',
    meaning: 'Projected full-year financial outcome combining closed actuals and remaining forecast.',
    formula: 'Closed Period Actuals (Jan–Sep) + Remaining Period Forecast (Oct–Dec)',
    sources: 'fact_financials (ACT + FCST)',
    limitation: 'Accuracy depends on Q4 seasonal and promotional assumptions.',
  },
  {
    name: 'Price-Volume-Mix (PVM) Bridge',
    meaning: 'Decomposes revenue variance into volume, SKU mix, net price, new SKUs, and FX.',
    formula: 'Vol = (Q1-Q0)·Σ(s0i·p0i); Mix = Q1·Σ((s1i-s0i)·p0i); Price = Σ(q1i·(p1i-p0i))',
    sources: 'fact_sales, fact_fx_rates',
    limitation: 'New SKUs without baseline volume are isolated as New Product Effect.',
  },
  {
    name: 'WAPE & Forecast Bias %',
    meaning: 'Volume-weighted forecast error and directional over/under-forecasting tendency.',
    formula: 'WAPE = Σ|Actual - Forecast| / Σ|Actual|; Bias = Σ(Forecast - Actual) / Σ|Actual| × 100',
    sources: 'fact_forecast, fact_financials',
    limitation: 'Evaluated strictly out-of-sample using rolling-origin validation.',
  },
];

export const MethodologyPage: React.FC = () => {
  const {
    dataQuality,
    dimensions,
    isCustomImported,
    importCustomFinancials,
    loadDemoData,
  } = useAppStore();

  const [formulaQuery, setFormulaQuery] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importPreview, setImportPreview] = useState<FinancialRecord[]>([]);

  const filteredFormulas = useMemo(
    () =>
      FORMULAS.filter(
        (f) =>
          f.name.toLowerCase().includes(formulaQuery.toLowerCase()) ||
          f.formula.toLowerCase().includes(formulaQuery.toLowerCase())
      ),
    [formulaQuery]
  );

  const githubUrl = import.meta.env.VITE_GITHUB_REPO_URL as string | undefined;
  const linkedinUrl = import.meta.env.VITE_LINKEDIN_URL as string | undefined;
  const portfolioUrl = (import.meta.env.VITE_PORTFOLIO_URL as string | undefined) || 'https://akbio.anjali-kumari-282k.workers.dev/';

  const handleDownloadImportTemplate = () => {
    exportToCsv('BudgetLens_Import_Template.csv', [
      {
        period: '2026-09',
        market_id: 'MKT-IN',
        department_id: 'DEPT-SLS',
        cost_center_id: 'CC-SLS-1',
        account_id: 'ACC-4010',
        scenario_id: 'ACT',
        local_currency: 'INR',
        amount_local: 1000000,
        exchange_rate: 1,
        amount_inr: 1000000,
      },
    ]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportErrors([]);
    setImportPreview([]);

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      if (rawRows.length > 25000) {
        setImportErrors(['Import exceeds 25,000 row browser safety limit.']);
        return;
      }

      const validMkts = new Set(dimensions.dim_market.map((m) => m.market_id));
      const validAccs = new Set(dimensions.dim_account.map((a) => a.account_id));
      const errors: string[] = [];
      const parsed: FinancialRecord[] = [];

      rawRows.forEach((r, idx) => {
        const rowNum = idx + 2;
        const period = String(r.period ?? '').trim();
        const marketId = String(r.market_id ?? '').trim();
        const deptId = String(r.department_id ?? 'DEPT-FIN').trim();
        const ccId = String(r.cost_center_id ?? 'CC-FIN-1').trim();
        const accId = String(r.account_id ?? '').trim();
        const scenId = String(r.scenario_id ?? 'ACT').trim();
        const ccy = String(r.local_currency ?? 'INR').trim() as CurrencyCode;
        const amtLoc = Number(r.amount_local);
        const fx = Number(r.exchange_rate ?? 1);
        const amtInr = Number(r.amount_inr ?? amtLoc * fx);

        if (!/^\d{4}-\d{2}$/.test(period)) errors.push(`Row ${rowNum}: Invalid period "${period}" (expected YYYY-MM).`);
        else if (!validMkts.has(marketId)) errors.push(`Row ${rowNum}: Unsupported market_id "${marketId}".`);
        else if (!validAccs.has(accId)) errors.push(`Row ${rowNum}: Unknown account_id "${accId}".`);
        else if (!Number.isFinite(amtLoc) || !Number.isFinite(fx) || fx <= 0) errors.push(`Row ${rowNum}: Invalid numeric amount or FX rate.`);
        else {
          parsed.push({
            period,
            market_id: marketId,
            department_id: deptId,
            cost_center_id: ccId,
            account_id: accId,
            scenario_id: scenId,
            local_currency: ccy,
            amount_local: amtLoc,
            exchange_rate: fx,
            amount_inr: amtInr,
          });
        }
      });

      if (errors.length > 0) setImportErrors(errors.slice(0, 10));
      else setImportPreview(parsed);
    } catch {
      setImportErrors(['Failed to parse file. Please upload a valid CSV or XLSX matching the template.']);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Data Architecture, Methodology &amp; Governance
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Star schema lineage, financial formula definitions, automated validation checks, downloads, and local data import
        </p>
      </div>

      {/* About Company & Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs leading-relaxed">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">About Aurevia Consumer Products (ACP)</h2>
          <p className="text-slate-600 dark:text-slate-300">
            BudgetLens models <strong>Aurevia Consumer Products</strong>, a fictional multinational FMCG company headquartered in Bengaluru, India, with ~INR 1,150+ Cr annual revenue across 5 markets (India, Saudi Arabia, UAE, UK, Singapore), 4 product categories (24 SKUs), 5 channels, 32 customers, and 12 departments.
          </p>
          <p className="text-slate-500">
            All financial figures are deterministically generated via <code>scripts/generate_data.py --seed 42</code> and calibrated to public FMCG benchmarks. No confidential or proprietary employer data is used.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">About the Builder</h2>
          <p className="text-slate-700 dark:text-slate-200 font-semibold">
            Anjali Kumari · Commercial Finance Analyst · CMA USA Candidate
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            An independent financial analytics portfolio project demonstrating budgeting, rolling forecasting, variance analysis, commercial margin modelling, SQL star-schema design, and automated management reporting.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={portfolioUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#10233F] dark:bg-[#2563EB] px-3 py-1.5 font-semibold text-white"
            >
              Portfolio <ExternalLink className="w-3 h-3" />
            </a>
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                GitHub Repo <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                LinkedIn <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Visual Technical Architecture & Enterprise Scaling Diagrams */}
      <ArchitectureDiagrams />

      {/* Data Quality Validation Results */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Database className="w-4 h-4 text-[#2563EB]" />
          <h2 className="text-sm font-bold">Automated Data Quality &amp; Reconciliation Checks</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {dataQuality.map((q) => (
            <div key={q.check} className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 flex items-start gap-2">
              {q.status === 'PASS' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{q.check}</div>
                <div className="text-slate-500">{q.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Searchable Financial Formulas */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Searchable Financial Metric Definitions</h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
            <input
              type="text"
              placeholder="Search formula or metric..."
              value={formulaQuery}
              onChange={(e) => setFormulaQuery(e.target.value)}
              className="pl-8 pr-3 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent w-64"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {filteredFormulas.map((f) => (
            <div key={f.name} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">{f.name}</div>
              <div className="text-slate-600 dark:text-slate-300">{f.meaning}</div>
              <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-800 p-1.5 rounded">{f.formula}</div>
              <div className="text-slate-400">Sources: {f.sources} · Note: {f.limitation}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Download Centre & Local Data Import */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-bold">Download Centre</h2>
          <p className="text-slate-500">Download the formula-driven 14-sheet Excel financial model or underlying datasets.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { label: 'Excel Financial Model (14 Sheets)', href: '/downloads/BudgetLens_Financial_Model.xlsx' },
              { label: 'Sample Financials CSV', href: '/downloads/sample_financials.csv' },
              { label: 'Sample Sales (5,000 Rows) CSV', href: '/downloads/sample_sales_5000.csv' },
              { label: 'Approved Budget CSV', href: '/downloads/budget_template.csv' },
              { label: 'Monthly FX Rates CSV', href: '/downloads/fx_rates.csv' },
            ].map((dl) => (
              <a
                key={dl.href}
                href={dl.href}
                download
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{dl.label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Controlled Local Data Import</h2>
            {isCustomImported && (
              <button
                type="button"
                onClick={() => {
                  setImportPreview([]);
                  loadDemoData();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Demo Dataset
              </button>
            )}
          </div>
          <p className="text-slate-500">
            Processed 100% locally in your browser. No data is uploaded to any server. Product-level PVM tabs require the full demo dataset.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadImportTemplate}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> Download Template
            </button>
            <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]">
              <Upload className="w-3.5 h-3.5" /> Upload CSV / XLSX
              <input type="file" accept=".csv,.xlsx" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
          {importErrors.length > 0 && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 p-2.5 text-red-700 dark:text-red-300 space-y-1">
              {importErrors.map((err, i) => <div key={i}>{err}</div>)}
            </div>
          )}
          {importPreview.length > 0 && (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-2.5 flex items-center justify-between">
              <span className="text-emerald-800 dark:text-emerald-300 font-medium">
                Validated {importPreview.length} rows ready to apply.
              </span>
              <button
                type="button"
                onClick={() => importCustomFinancials(importPreview)}
                className="rounded bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700"
              >
                Apply Dataset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
