import { create } from 'zustand';
import {
  BusinessEventRecord,
  ComparisonBasis,
  CurrencyCode,
  DataQualityCheck,
  DimAccount,
  DimCostCenter,
  DimCustomer,
  DimDate,
  DimDepartment,
  DimMarket,
  DimProduct,
  DisplayUnit,
  FinancialRecord,
  ForecastSnapshotRecord,
  FxRateRecord,
  HeadcountRecord,
  MaterialityThresholds,
  SalesCustomerRecord,
  SalesProductRecord,
  TimeHorizon,
  TradeSpendRecord,
} from '../types/financial';
import { DEFAULT_MATERIALITY_THRESHOLDS } from '../features/financial-engine/variance';

export interface BudgetReallocation {
  id: string;
  fromDeptId: string;
  toDeptId: string;
  amountInr: number;
  note: string;
  createdAt: string;
}

export interface SavedScenario {
  id: string;
  name: string;
  assumptions: ScenarioAssumptions;
  createdAt: string;
}

export interface ScenarioAssumptions {
  volumeGrowthPct: number;
  priceChangePct: number;
  promoDiscountDeltaPct: number;
  returnsRateDeltaPct: number;
  rebateDeltaPct: number;
  rawMaterialInflationPct: number;
  logisticsInflationPct: number;
  salaryIncreasePct: number;
  additionalHeadcount: number;
  marketingDeltaPct: number;
  techDeltaPct: number;
  fixedCostDeltaPct: number;
  fxShockPct: number;
  taxRatePct: number;
}

export const DEFAULT_SCENARIO_ASSUMPTIONS: ScenarioAssumptions = {
  volumeGrowthPct: 0,
  priceChangePct: 0,
  promoDiscountDeltaPct: 0,
  returnsRateDeltaPct: 0,
  rebateDeltaPct: 0,
  rawMaterialInflationPct: 0,
  logisticsInflationPct: 0,
  salaryIncreasePct: 0,
  additionalHeadcount: 0,
  marketingDeltaPct: 0,
  techDeltaPct: 0,
  fixedCostDeltaPct: 0,
  fxShockPct: 0,
  taxRatePct: 25.2,
};

interface DimensionsBundle {
  dim_date: DimDate[];
  dim_market: DimMarket[];
  dim_product: DimProduct[];
  dim_customer: DimCustomer[];
  dim_department: DimDepartment[];
  dim_cost_center: DimCostCenter[];
  dim_account: DimAccount[];
}

interface AppState {
  isLoading: boolean;
  isLoaded: boolean;
  loadProgress: number;
  loadStatus: string;
  loadError: string | null;
  isCustomImported: boolean;

  dimensions: DimensionsBundle;
  financials: FinancialRecord[];
  salesByProduct: SalesProductRecord[];
  salesByCustomer: SalesCustomerRecord[];
  headcount: HeadcountRecord[];
  tradeSpend: TradeSpendRecord[];
  fxRates: FxRateRecord[];
  forecasts: ForecastSnapshotRecord[];
  businessEvents: BusinessEventRecord[];
  dataQuality: DataQualityCheck[];

  // Global Synchronized Filters
  selectedPeriod: string;
  horizon: TimeHorizon;
  marketId: string;
  currency: CurrencyCode;
  displayUnit: DisplayUnit;
  comparisonBasis: ComparisonBasis;
  useConstantCurrency: boolean;
  theme: 'light' | 'dark';
  materiality: MaterialityThresholds;

  // Guided tour
  tourOpen: boolean;
  tourStep: number;

  // Working Scenarios & Reallocations
  reallocations: BudgetReallocation[];
  savedScenarios: SavedScenario[];

  loadDemoData: () => Promise<void>;
  importCustomFinancials: (rows: FinancialRecord[]) => void;
  setFilter: (patch: Partial<Pick<AppState, 'selectedPeriod' | 'horizon' | 'marketId' | 'currency' | 'displayUnit' | 'comparisonBasis' | 'useConstantCurrency'>>) => void;
  resetFilters: () => void;
  toggleTheme: () => void;
  setMateriality: (m: MaterialityThresholds) => void;
  setTour: (open: boolean, step?: number) => void;
  addReallocation: (r: Omit<BudgetReallocation, 'id' | 'createdAt'>) => void;
  resetReallocations: () => void;
  saveScenario: (name: string, assumptions: ScenarioAssumptions) => void;
  deleteScenario: (id: string) => void;
}

const SCENARIO_STORAGE_KEY = 'budgetlens_saved_scenarios_v1';

function loadStoredScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(SCENARIO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  isLoading: false,
  isLoaded: false,
  loadProgress: 0,
  loadStatus: 'Initializing financial engine...',
  loadError: null,
  isCustomImported: false,

  dimensions: {
    dim_date: [],
    dim_market: [],
    dim_product: [],
    dim_customer: [],
    dim_department: [],
    dim_cost_center: [],
    dim_account: [],
  },
  financials: [],
  salesByProduct: [],
  salesByCustomer: [],
  headcount: [],
  tradeSpend: [],
  fxRates: [],
  forecasts: [],
  businessEvents: [],
  dataQuality: [],

  selectedPeriod: '2026-09',
  horizon: 'YTD',
  marketId: 'ALL',
  currency: 'INR',
  displayUnit: 'crores',
  comparisonBasis: 'BUD',
  useConstantCurrency: false,
  theme: 'light',
  materiality: DEFAULT_MATERIALITY_THRESHOLDS,

  tourOpen: false,
  tourStep: 0,

  reallocations: [],
  savedScenarios: loadStoredScenarios(),

  loadDemoData: async () => {
    if (get().isLoading) return;
    set({ isLoading: true, loadError: null, loadProgress: 5, loadStatus: 'Loading dimensions & chart of accounts...' });
    try {
      const fetchJson = async <T,>(path: string, pct: number, status: string): Promise<T> => {
        const res = await fetch(path);
        if (!res.ok) throw new Error(`Failed to fetch ${path}: ${res.status}`);
        const data = (await res.json()) as T;
        set({ loadProgress: pct, loadStatus: status });
        return data;
      };

      // Stage 1: Critical core datasets for immediate dashboard rendering (~2.7 MB)
      const [dimensions, fxRates, businessEvents, dataQuality, financials] = await Promise.all([
        fetchJson<DimensionsBundle>('/data/dimensions.json', 20, 'Loaded dimensions & markets...'),
        fetchJson<FxRateRecord[]>('/data/fx_rates.json', 35, 'Loaded FX rate curves...'),
        fetchJson<BusinessEventRecord[]>('/data/business_events.json', 45, 'Loaded business events...'),
        fetchJson<DataQualityCheck[]>('/data/data_quality.json', 55, 'Verified data quality checks...'),
        fetchJson<FinancialRecord[]>('/data/financials.json', 85, 'Loaded Management P&L & budgets...'),
      ]);

      set({
        isLoaded: true,
        loadProgress: 90,
        loadStatus: 'Syncing commercial sub-ledgers...',
        isCustomImported: false,
        dimensions,
        financials,
        fxRates,
        businessEvents,
        dataQuality,
      });

      // Stage 2: Background commercial, headcount & forecast snapshots (non-blocking)
      const [salesByProduct, salesByCustomer, headcount, tradeSpend, forecasts] = await Promise.all([
        fetchJson<SalesProductRecord[]>('/data/sales_by_product.json', 94, 'Loaded product analytics...'),
        fetchJson<SalesCustomerRecord[]>('/data/sales_by_customer.json', 96, 'Loaded customer analytics...'),
        fetchJson<HeadcountRecord[]>('/data/headcount.json', 98, 'Loaded headcount & payroll...'),
        fetchJson<TradeSpendRecord[]>('/data/trade_spend.json', 99, 'Loaded trade spend...'),
        fetchJson<ForecastSnapshotRecord[]>('/data/forecast.json', 100, 'All datasets ready'),
      ]);

      set({
        isLoading: false,
        loadProgress: 100,
        loadStatus: 'All datasets ready',
        salesByProduct,
        salesByCustomer,
        headcount,
        tradeSpend,
        forecasts,
      });
    } catch (err) {
      set({
        isLoading: false,
        loadError: err instanceof Error ? err.message : 'Failed to load financial dataset',
      });
    }
  },

  importCustomFinancials: (rows) => {
    set({ financials: rows, isCustomImported: true });
  },

  setFilter: (patch) => {
    set((state) => {
      const next = { ...state, ...patch };
      // Prevent incompatible multi-market local currency aggregation
      if (patch.marketId === 'ALL' && next.currency !== 'INR' && next.currency !== 'USD') {
        next.currency = 'INR';
      }
      return next;
    });
  },

  resetFilters: () =>
    set({
      selectedPeriod: '2026-09',
      horizon: 'YTD',
      marketId: 'ALL',
      currency: 'INR',
      displayUnit: 'crores',
      comparisonBasis: 'BUD',
      useConstantCurrency: false,
    }),

  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', next === 'dark');
      return { theme: next };
    }),

  setMateriality: (materiality) => set({ materiality }),

  setTour: (tourOpen, tourStep) =>
    set((state) => ({ tourOpen, tourStep: tourStep ?? state.tourStep })),

  addReallocation: (r) =>
    set((state) => ({
      reallocations: [
        ...state.reallocations,
        { ...r, id: `REAL-${Date.now()}`, createdAt: new Date().toISOString() },
      ],
    })),

  resetReallocations: () => set({ reallocations: [] }),

  saveScenario: (name, assumptions) =>
    set((state) => {
      const next: SavedScenario[] = [
        {
          id: `SCN-${Date.now()}`,
          name,
          assumptions,
          createdAt: new Date().toISOString(),
        },
        ...state.savedScenarios,
      ];
      try {
        localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { savedScenarios: next };
    }),

  deleteScenario: (id) =>
    set((state) => {
      const next = state.savedScenarios.filter((s) => s.id !== id);
      try {
        localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { savedScenarios: next };
    }),
}));
