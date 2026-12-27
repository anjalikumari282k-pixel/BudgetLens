import { PnlSummary } from '../../types/financial';
import { DEFAULT_SCENARIO_ASSUMPTIONS, ScenarioAssumptions } from '../../stores/useAppStore';
import { safeDivide } from '../../utils/formatters';

export const BUILTIN_SCENARIOS: Record<'Base' | 'Upside' | 'Downside', ScenarioAssumptions> = {
  Base: { ...DEFAULT_SCENARIO_ASSUMPTIONS },
  Upside: {
    ...DEFAULT_SCENARIO_ASSUMPTIONS,
    volumeGrowthPct: 6,
    priceChangePct: 2.5,
    promoDiscountDeltaPct: -1,
    rawMaterialInflationPct: -2,
    logisticsInflationPct: -1.5,
    marketingDeltaPct: 3,
  },
  Downside: {
    ...DEFAULT_SCENARIO_ASSUMPTIONS,
    volumeGrowthPct: -6,
    priceChangePct: -1.5,
    promoDiscountDeltaPct: 2.5,
    returnsRateDeltaPct: 1,
    rawMaterialInflationPct: 7,
    logisticsInflationPct: 5,
    fxShockPct: -2,
  },
};

/**
 * Project Full-Year 2026 P&L by keeping closed 9M YTD Actuals immutable
 * and applying scenario assumptions strictly to the remaining 3M Forecast.
 */
export function simulateFullYearScenario(
  closedYtd: PnlSummary,
  baseForecastQ4: PnlSummary,
  a: ScenarioAssumptions
): PnlSummary {
  const volMult = 1 + a.volumeGrowthPct / 100;
  const priceMult = 1 + a.priceChangePct / 100;
  const fxMult = 1 + a.fxShockPct / 100;

  const q4Gross = baseForecastQ4.grossSales * volMult * priceMult * fxMult;
  const q4Returns = Math.max(0, baseForecastQ4.salesReturns * volMult * (1 + a.returnsRateDeltaPct / 100) * fxMult);
  const q4Trade = baseForecastQ4.tradeDiscounts * volMult * priceMult * fxMult;
  const q4Promo = Math.max(0, baseForecastQ4.promoDiscounts * volMult * (1 + a.promoDiscountDeltaPct / 100) * fxMult);
  const q4Rebate = Math.max(0, baseForecastQ4.customerRebates * volMult * (1 + a.rebateDeltaPct / 100) * fxMult);
  const q4Ded = q4Returns + q4Trade + q4Promo + q4Rebate;
  const q4NetRev = q4Gross - q4Ded;

  const q4Cogs = baseForecastQ4.cogs * volMult * (1 + a.rawMaterialInflationPct / 100) * fxMult;

  const q4Selling = baseForecastQ4.sellingExp * (1 + a.fixedCostDeltaPct / 100) * fxMult;
  const q4Marketing = baseForecastQ4.marketingExp * (1 + a.marketingDeltaPct / 100) * fxMult;
  const q4Dist = baseForecastQ4.distributionExp * volMult * (1 + a.logisticsInflationPct / 100) * fxMult;
  // Additional headcount cost ~ INR 1.1L/month * 3 months per head
  const extraPayroll = a.additionalHeadcount * 110_000 * 3;
  const q4Emp = (baseForecastQ4.employeeExp * (1 + a.salaryIncreasePct / 100) + extraPayroll) * fxMult;
  const q4Admin = baseForecastQ4.adminExp * (1 + a.fixedCostDeltaPct / 100) * fxMult;
  const q4Tech = baseForecastQ4.techExp * (1 + a.techDeltaPct / 100) * fxMult;
  const q4Other = baseForecastQ4.otherOpex * (1 + a.fixedCostDeltaPct / 100) * fxMult;

  // Combine immutable closed YTD + simulated Q4
  const grossSales = closedYtd.grossSales + q4Gross;
  const salesReturns = closedYtd.salesReturns + q4Returns;
  const tradeDiscounts = closedYtd.tradeDiscounts + q4Trade;
  const promoDiscounts = closedYtd.promoDiscounts + q4Promo;
  const customerRebates = closedYtd.customerRebates + q4Rebate;
  const totalDeductions = salesReturns + tradeDiscounts + promoDiscounts + customerRebates;
  const netRevenue = grossSales - totalDeductions;

  const cogs = closedYtd.cogs + q4Cogs;
  const grossProfit = netRevenue - cogs;

  const sellingExp = closedYtd.sellingExp + q4Selling;
  const marketingExp = closedYtd.marketingExp + q4Marketing;
  const distributionExp = closedYtd.distributionExp + q4Dist;
  const employeeExp = closedYtd.employeeExp + q4Emp;
  const adminExp = closedYtd.adminExp + q4Admin;
  const techExp = closedYtd.techExp + q4Tech;
  const otherOpex = closedYtd.otherOpex + q4Other;
  const totalOpex = sellingExp + marketingExp + distributionExp + employeeExp + adminExp + techExp + otherOpex;

  const ebitda = grossProfit - totalOpex;
  const da = closedYtd.da + baseForecastQ4.da;
  const ebit = ebitda - da;
  const nonOpIncome = closedYtd.nonOpIncome + baseForecastQ4.nonOpIncome;
  const financeCosts = closedYtd.financeCosts + baseForecastQ4.financeCosts;
  const pbt = ebit + nonOpIncome - financeCosts;
  const q4Pbt = (q4NetRev - q4Cogs - (q4Selling + q4Marketing + q4Dist + q4Emp + q4Admin + q4Tech + q4Other) - baseForecastQ4.da + baseForecastQ4.nonOpIncome - baseForecastQ4.financeCosts);
  const q4Tax = Math.max(0, q4Pbt * (a.taxRatePct / 100));
  const taxExpense = closedYtd.taxExpense + q4Tax;
  const netIncome = pbt - taxExpense;

  const pct = (n: number, d: number) => {
    const r = safeDivide(n, d);
    return r === null ? null : r * 100;
  };

  return {
    grossSales,
    salesReturns,
    tradeDiscounts,
    promoDiscounts,
    customerRebates,
    totalDeductions,
    netRevenue,
    cogs,
    grossProfit,
    grossMarginPct: pct(grossProfit, netRevenue),
    sellingExp,
    marketingExp,
    distributionExp,
    employeeExp,
    adminExp,
    techExp,
    otherOpex,
    totalOpex,
    opexPctRev: pct(totalOpex, netRevenue),
    ebitda,
    ebitdaMarginPct: pct(ebitda, netRevenue),
    da,
    ebit,
    operatingMarginPct: pct(ebit, netRevenue),
    nonOpIncome,
    financeCosts,
    pbt,
    taxExpense,
    effectiveTaxRate: pct(taxExpense, pbt),
    netIncome,
    netMarginPct: pct(netIncome, netRevenue),
  };
}

export function solveGoalSeek(
  closedYtd: PnlSummary,
  baseQ4: PnlSummary,
  currentAssumptions: ScenarioAssumptions,
  targetMetric: 'ebitda' | 'netRevenue' | 'netIncome',
  targetValue: number,
  driverKey: 'volumeGrowthPct' | 'priceChangePct' | 'rawMaterialInflationPct' | 'marketingDeltaPct'
): { feasible: boolean; requiredValue: number | null; message: string } {
  const bounds: Record<typeof driverKey, [number, number]> = {
    volumeGrowthPct: [-30, 50],
    priceChangePct: [-20, 30],
    rawMaterialInflationPct: [-25, 35],
    marketingDeltaPct: [-50, 50],
  };
  const [lo, hi] = bounds[driverKey];

  const evalAt = (val: number) => {
    const res = simulateFullYearScenario(closedYtd, baseQ4, {
      ...currentAssumptions,
      [driverKey]: val,
    });
    return res[targetMetric];
  };

  const fLo = evalAt(lo) - targetValue;
  const fHi = evalAt(hi) - targetValue;

  if (fLo * fHi > 0) {
    return {
      feasible: false,
      requiredValue: null,
      message: `Target is infeasible within realistic single-driver bounds (${lo}% to +${hi}%).`,
    };
  }

  let a = lo;
  let b = hi;
  for (let i = 0; i < 40; i++) {
    const mid = (a + b) / 2;
    const fMid = evalAt(mid) - targetValue;
    if (Math.abs(fMid) < 100) {
      return {
        feasible: true,
        requiredValue: mid,
        message: `Requires ${driverKey} = ${mid >= 0 ? '+' : ''}${mid.toFixed(2)}% in Q4.`,
      };
    }
    if ((evalAt(a) - targetValue) * fMid <= 0) b = mid;
    else a = mid;
  }
  const mid = (a + b) / 2;
  return {
    feasible: true,
    requiredValue: mid,
    message: `Requires ${driverKey} = ${mid >= 0 ? '+' : ''}${mid.toFixed(2)}% in Q4.`,
  };
}
