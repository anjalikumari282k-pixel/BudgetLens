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
  componentDidCatch(error: Error) {
    if (
      /Failed to fetch dynamically imported module|ChunkLoadError|Loading chunk/i.test(error.message) &&
      !sessionStorage.getItem('budgetlens_chunk_reload')
    ) {
      sessionStorage.setItem('budgetlens_chunk_reload', '1');
      window.location.reload();
    }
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
  const { isLoaded, loadStatus } = useAppStore();
  const statusText = isLoaded ? 'Rendering interactive dashboards & charts...' : loadStatus;

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-16 h-16 animate-spin" viewBox="0 0 64 64" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="#2563EB"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="110 60"
          />
        </svg>
      </div>
      <div className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
        Loading Aurevia Consumer Products Model
      </div>
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {statusText}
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
