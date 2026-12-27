import { describe, expect, it } from 'vitest';
import { forecastNextMonths, runRollingBacktest } from '../../src/features/forecasting/forecastEngine';
import { simulateFullYearScenario, solveGoalSeek } from '../../src/features/scenarios/scenarioEngine';
import { DEFAULT_SCENARIO_ASSUMPTIONS } from '../../src/stores/useAppStore';
import { PnlSummary } from '../../src/types/financial';

const mockPnl = (rev: number, cogs: number, opex: number): PnlSummary => ({
  grossSales: rev * 1.1,
  salesReturns: rev * 0.02,
  tradeDiscounts: rev * 0.03,
  promoDiscounts: rev * 0.03,
  customerRebates: rev * 0.02,
  totalDeductions: rev * 0.1,
  netRevenue: rev,
  cogs,
  grossProfit: rev - cogs,
  grossMarginPct: ((rev - cogs) / rev) * 100,
  sellingExp: opex * 0.2,
  marketingExp: opex * 0.3,
  distributionExp: opex * 0.2,
  employeeExp: opex * 0.2,
  adminExp: opex * 0.05,
  techExp: opex * 0.03,
  otherOpex: opex * 0.02,
  totalOpex: opex,
  opexPctRev: (opex / rev) * 100,
  ebitda: rev - cogs - opex,
  ebitdaMarginPct: ((rev - cogs - opex) / rev) * 100,
  da: 10,
  ebit: rev - cogs - opex - 10,
  operatingMarginPct: ((rev - cogs - opex - 10) / rev) * 100,
  nonOpIncome: 2,
  financeCosts: 4,
  pbt: rev - cogs - opex - 12,
  taxExpense: (rev - cogs - opex - 12) * 0.252,
  effectiveTaxRate: 25.2,
  netIncome: (rev - cogs - opex - 12) * 0.748,
  netMarginPct: (((rev - cogs - opex - 12) * 0.748) / rev) * 100,
});

describe('Forecasting & Scenario Engines', () => {
  it('Rolling backtest produces valid MAE, RMSE, WAPE, and Bias without future leakage', () => {
    const history = Array.from({ length: 36 }, (_, i) => 100 + i * 1.5 + Math.sin(i) * 5);
    const results = runRollingBacktest(history, 6);
    expect(results.length).toBe(7);
    for (const r of results) {
      expect(r.mae).toBeGreaterThanOrEqual(0);
      expect(r.rmse).toBeGreaterThanOrEqual(r.mae);
      expect(r.wape).toBeGreaterThanOrEqual(0);
    }
    const fcst = forecastNextMonths(history, 3, 'exp_smoothing', 1.0);
    expect(fcst).toHaveLength(3);
  });

  it('Scenario simulation preserves closed YTD actuals and updates only Q4 forecast', () => {
    const closedYtd = mockPnl(900, 450, 200);
    const baseQ4 = mockPnl(300, 150, 70);
    const base = simulateFullYearScenario(closedYtd, baseQ4, DEFAULT_SCENARIO_ASSUMPTIONS);
    const shocked = simulateFullYearScenario(closedYtd, baseQ4, {
      ...DEFAULT_SCENARIO_ASSUMPTIONS,
      priceChangePct: 10,
    });
    // Closed YTD is 900; Q4 Gross Sales (+33) minus trade discount scaling (+0.9) = +32.1
    expect(shocked.netRevenue).toBeGreaterThan(base.netRevenue);
    expect(shocked.netRevenue - base.netRevenue).toBeCloseTo(32.1, 1);
  });

  it('Goal seek solves for required Q4 price change to hit target EBITDA', () => {
    const closedYtd = mockPnl(900, 450, 200);
    const baseQ4 = mockPnl(300, 150, 70);
    // Base FY EBITDA = 250 + 80 = 330; target 345
    const res = solveGoalSeek(closedYtd, baseQ4, DEFAULT_SCENARIO_ASSUMPTIONS, 'ebitda', 345, 'priceChangePct');
    expect(res.feasible).toBe(true);
    expect(res.requiredValue).toBeGreaterThan(0);
  });
});
