import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Scale,
  Building2,
  TrendingUp,
  LineChart,
  Sliders,
  Lightbulb,
  BookOpen,
  Menu,
  X,
  RotateCcw,
  Sun,
  Moon,
  Compass,
  Download,
} from 'lucide-react';
import { Logo } from '../shared/Logo';
import { useAppStore } from '../../stores/useAppStore';
import { CurrencyCode, DisplayUnit, TimeHorizon } from '../../types/financial';
import { GuidedTourModal } from '../shared/GuidedTourModal';
import { exportToCsv } from '../../utils/export';

const NAV_ITEMS = [
  { to: '/', label: 'Executive Overview', num: '01', icon: LayoutDashboard },
  { to: '/financial-statements', label: 'Financial Statements', num: '02', icon: FileSpreadsheet },
  { to: '/budget-vs-actual', label: 'Budget vs Actual', num: '03', icon: Scale },
  { to: '/cost-centres', label: 'Cost Centre Analysis', num: '04', icon: Building2 },
  { to: '/revenue-margin', label: 'Revenue & Margin', num: '05', icon: TrendingUp },
  { to: '/forecast', label: 'Rolling Forecast', num: '06', icon: LineChart },
  { to: '/scenarios', label: 'Scenario Planning', num: '07', icon: Sliders },
  { to: '/insights', label: 'Management Insights', num: '08', icon: Lightbulb },
  { to: '/methodology', label: 'Data & Methodology', num: '09', icon: BookOpen },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const {
    dimensions,
    financials,
    selectedPeriod,
    horizon,
    marketId,
    currency,
    displayUnit,
    comparisonBasis,
    useConstantCurrency,
    theme,
    isCustomImported,
    setFilter,
    resetFilters,
    toggleTheme,
    setTour,
  } = useAppStore();

  const availablePeriods = ['2026-09', '2026-08', '2026-07', '2026-06', '2026-05', '2026-04', '2026-03', '2026-02', '2026-01', '2025-12', '2025-09'];

  const handleQuickExport = () => {
    const slice = financials.filter((r) => r.period === selectedPeriod && (marketId === 'ALL' || r.market_id === marketId));
    exportToCsv(`budgetlens_${selectedPeriod}_${marketId}.csv`, slice as unknown as Record<string, unknown>[]);
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] dark:bg-slate-950 text-[#14213D] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 transition-all ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <Logo collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#10233F] text-white dark:bg-[#2563EB]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate">
                    <span className="opacity-60 mr-1.5 tabular-nums">{item.num}</span>
                    {item.label}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <button
              type="button"
              onClick={() => setTour(true, 0)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60"
            >
              <Compass className="w-3.5 h-3.5" />
              Explore a Financial Case Study
            </button>
            <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
              Aurevia Consumer Products · Cut-off Sep 2026
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full p-4 flex flex-col z-10 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <Logo />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 mt-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-[#10233F] text-white dark:bg-[#2563EB]'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Filter Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {isCustomImported ? 'Custom Imported Dataset' : 'Interactive demo · Synthetic financial data'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="sr-only" htmlFor="filter-period">Reporting Period</label>
              <select
                id="filter-period"
                value={selectedPeriod}
                onChange={(e) => setFilter({ selectedPeriod: e.target.value })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
              >
                {availablePeriods.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <label className="sr-only" htmlFor="filter-horizon">Horizon</label>
              <select
                id="filter-horizon"
                value={horizon}
                onChange={(e) => setFilter({ horizon: e.target.value as TimeHorizon })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
              >
                <option value="MTD">MTD</option>
                <option value="QTD">QTD</option>
                <option value="YTD">YTD</option>
                <option value="FY">FY (incl. LE)</option>
                <option value="R3M">Rolling 3M</option>
                <option value="R6M">Rolling 6M</option>
                <option value="R12M">Rolling 12M</option>
              </select>

              <label className="sr-only" htmlFor="filter-market">Market</label>
              <select
                id="filter-market"
                value={marketId}
                onChange={(e) => setFilter({ marketId: e.target.value })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
              >
                <option value="ALL">All Markets (Consolidated)</option>
                {dimensions.dim_market.map((m) => (
                  <option key={m.market_id} value={m.market_id}>
                    {m.market_name} ({m.local_currency})
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="filter-currency">Currency</label>
              <select
                id="filter-currency"
                value={currency}
                onChange={(e) => setFilter({ currency: e.target.value as CurrencyCode })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                {marketId !== 'ALL' && (
                  <>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="SGD">SGD (S$)</option>
                  </>
                )}
              </select>

              <label className="sr-only" htmlFor="filter-unit">Display Unit</label>
              <select
                id="filter-unit"
                value={displayUnit}
                onChange={(e) => setFilter({ displayUnit: e.target.value as DisplayUnit })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
              >
                <option value="crores">Crores (Cr)</option>
                <option value="lakhs">Lakhs (L)</option>
                <option value="millions">Millions (M)</option>
                <option value="thousands">Thousands (K)</option>
                <option value="actual">Exact Units</option>
              </select>

              <label className="sr-only" htmlFor="filter-comp">Comparison</label>
              <select
                id="filter-comp"
                value={comparisonBasis}
                onChange={(e) => setFilter({ comparisonBasis: e.target.value as 'BUD' | 'PY' })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
              >
                <option value="BUD">vs Budget</option>
                <option value="PY">vs Prior Year</option>
              </select>

              <button
                type="button"
                onClick={() => setFilter({ useConstantCurrency: !useConstantCurrency })}
                title="Toggle Constant Currency (Budget FX rates)"
                className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                  useConstantCurrency
                    ? 'bg-purple-50 border-purple-300 text-purple-700 dark:bg-purple-950/60 dark:border-purple-700 dark:text-purple-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {useConstantCurrency ? 'Constant FX' : 'Reported FX'}
              </button>

              <button
                type="button"
                onClick={handleQuickExport}
                title="Export filtered slice to CSV"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Export CSV"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={resetFilters}
                title="Reset all filters"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Reset filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                title="Toggle light/dark theme"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto" key={location.pathname}>
          {children}
        </main>
      </div>

      <GuidedTourModal />
    </div>
  );
};
