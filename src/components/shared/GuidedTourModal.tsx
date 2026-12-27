import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ArrowRight, ArrowLeft, RotateCcw, Compass } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useFilteredFinancials } from '../../hooks/useFilteredFinancials';
import { formatMoney, formatPercent, formatBps } from '../../utils/formatters';
import { computeMarginBps } from '../../features/financial-engine/variance';

export const GuidedTourModal: React.FC = () => {
  const navigate = useNavigate();
  const { tourOpen, tourStep, setTour, resetFilters } = useAppStore();
  const { actualPnl, budgetPnl, currency, displayUnit, displayFxRate, selectedPeriod, horizon } =
    useFilteredFinancials();

  if (!tourOpen) return null;

  const revVarPct =
    budgetPnl.netRevenue > 0
      ? ((actualPnl.netRevenue - budgetPnl.netRevenue) / budgetPnl.netRevenue) * 100
      : null;
  const ebitdaVar = actualPnl.ebitda - budgetPnl.ebitda;
  const gmBps = computeMarginBps(actualPnl.grossMarginPct, budgetPnl.grossMarginPct);
  const cogsVar = actualPnl.cogs - budgetPnl.cogs;

  const steps = [
    {
      title: 'Step 1: Executive Performance',
      route: '/',
      summary: `For ${selectedPeriod} (${horizon}), consolidated Net Revenue is ${formatMoney(actualPnl.netRevenue, currency, displayUnit, displayFxRate)} (${formatPercent(revVarPct, 1, true)} vs Budget). Let's check whether top-line growth translated into profit.`,
    },
    {
      title: 'Step 2: Material EBITDA Variance',
      route: '/',
      summary: `EBITDA stands at ${formatMoney(actualPnl.ebitda, currency, displayUnit, displayFxRate)} vs Budget ${formatMoney(budgetPnl.ebitda, currency, displayUnit, displayFxRate)}, a variance of ${formatMoney(ebitdaVar, currency, displayUnit, displayFxRate)}.`,
    },
    {
      title: 'Step 3: Margin & Cost Drivers',
      route: '/budget-vs-actual',
      summary: `Gross Margin moved by ${formatBps(gmBps)} vs Budget, driven by COGS variance of ${formatMoney(cogsVar, currency, displayUnit, displayFxRate)} (raw material inflation) plus Distribution & Promotional variances.`,
    },
    {
      title: 'Step 4: Cost Centre & Department Drill-Down',
      route: '/cost-centres',
      summary: 'Inspect Supply Chain logistics surcharges, Marketing overspend, and IT unbudgeted cloud spend alongside favourable IT/R&D hiring delays—and test a budget reallocation.',
    },
    {
      title: 'Step 5: Commercial & Product Margin Analysis',
      route: '/revenue-margin',
      summary: 'Explore the Price-Volume-Mix bridge, Biscuits & Chocolate margin compression, KSA promotional intensity, and customer contribution quadrants.',
    },
    {
      title: 'Step 6: Rolling Forecast & Backtesting',
      route: '/forecast',
      summary: 'Compare 6 forecasting methods (Run-Rate, Moving Average, Seasonal Naive, Seasonal, Exponential Smoothing, Driver-Based) and inspect rolling-origin WAPE & Bias.',
    },
    {
      title: 'Step 7: What-If Scenario & Goal Seek',
      route: '/scenarios',
      summary: 'Adjust price, volume, raw material inflation, or FX assumptions on remaining forecast months while keeping closed actuals immutable, or solve for a target EBITDA.',
    },
    {
      title: 'Step 8: Automated Management Report',
      route: '/insights',
      summary: 'Review rule-based, numerically grounded management commentary ranked by materiality and export a board-ready Management Reporting Pack.',
    },
  ];

  const current = steps[Math.min(tourStep, steps.length - 1)];

  const goToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, idx));
    setTour(true, clamped);
    navigate(steps[clamped].route);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-full max-w-md rounded-2xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 shadow-2xl p-5 no-print">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
          <Compass className="w-4 h-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Financial Case Study ({tourStep + 1} / {steps.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => setTour(false, 0)}
          aria-label="Close guided tour"
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <h4 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{current.title}</h4>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        {current.summary}
      </p>

      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            resetFilters();
            goToStep(0);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={tourStep === 0}
            onClick={() => goToStep(tourStep - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          {tourStep < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => goToStep(tourStep + 1)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTour(false, 0)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Finish Tour
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
