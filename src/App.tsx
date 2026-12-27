import React, { Component, Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { useAppStore } from './stores/useAppStore';

class ErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          <strong>Something went wrong rendering this view:</strong> {this.state.message}
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="ml-4 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Recover View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ExecutiveOverviewPage = lazy(() =>
  import('./pages/ExecutiveOverview/ExecutiveOverviewPage').then((m) => ({ default: m.ExecutiveOverviewPage }))
);
const FinancialStatementsPage = lazy(() =>
  import('./pages/FinancialStatements/FinancialStatementsPage').then((m) => ({ default: m.FinancialStatementsPage }))
);
const BudgetActualPage = lazy(() =>
  import('./pages/BudgetActual/BudgetActualPage').then((m) => ({ default: m.BudgetActualPage }))
);
const CostCentrePage = lazy(() =>
  import('./pages/CostCentre/CostCentrePage').then((m) => ({ default: m.CostCentrePage }))
);
const RevenueMarginPage = lazy(() =>
  import('./pages/RevenueMargin/RevenueMarginPage').then((m) => ({ default: m.RevenueMarginPage }))
);
const ForecastingPage = lazy(() =>
  import('./pages/Forecasting/ForecastingPage').then((m) => ({ default: m.ForecastingPage }))
);
const ScenarioPlanningPage = lazy(() =>
  import('./pages/ScenarioPlanning/ScenarioPlanningPage').then((m) => ({ default: m.ScenarioPlanningPage }))
);
const ManagementInsightsPage = lazy(() =>
  import('./pages/ManagementInsights/ManagementInsightsPage').then((m) => ({ default: m.ManagementInsightsPage }))
);
const MethodologyPage = lazy(() =>
  import('./pages/Methodology/MethodologyPage').then((m) => ({ default: m.MethodologyPage }))
);

const LoadingSkeleton: React.FC = () => {
  const { loadProgress, loadStatus } = useAppStore();
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, loadProgress)) / 100) * circumference;

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="#2563EB"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <span className="absolute text-base font-bold text-slate-900 dark:text-white tabular-nums">
          {loadProgress}%
        </span>
      </div>
      <div className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
        Loading Aurevia Consumer Products Model
      </div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {loadStatus}
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  const { isLoaded, isLoading, loadError, loadDemoData } = useAppStore();

  useEffect(() => {
    if (!isLoaded && !isLoading && !loadError) {
      loadDemoData();
    }
  }, [isLoaded, isLoading, loadError, loadDemoData]);

  return (
    <BrowserRouter>
      <AppShell>
        {loadError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            <strong>Failed to load financial dataset:</strong> {loadError}
            <button
              type="button"
              onClick={() => loadDemoData()}
              className="ml-4 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : !isLoaded ? (
          <LoadingSkeleton />
        ) : (
          <ErrorBoundary>
            <Suspense fallback={<LoadingSkeleton />}>
              <Routes>
                <Route path="/" element={<ExecutiveOverviewPage />} />
                <Route path="/financial-statements" element={<FinancialStatementsPage />} />
                <Route path="/budget-vs-actual" element={<BudgetActualPage />} />
                <Route path="/cost-centres" element={<CostCentrePage />} />
                <Route path="/revenue-margin" element={<RevenueMarginPage />} />
                <Route path="/forecast" element={<ForecastingPage />} />
                <Route path="/scenarios" element={<ScenarioPlanningPage />} />
                <Route path="/insights" element={<ManagementInsightsPage />} />
                <Route path="/methodology" element={<MethodologyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        )}
      </AppShell>
    </BrowserRouter>
  );
};

export default App;
