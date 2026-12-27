import { FinancialRecord, PnlSummary, TimeHorizon } from '../../types/financial';
import { safeDivide } from '../../utils/formatters';

export const CUTOFF_PERIOD = '2026-09';

export function getPeriodsForHorizon(selectedPeriod: string, horizon: TimeHorizon): string[] {
  const [yrStr, moStr] = selectedPeriod.split('-');
  const yr = Number(yrStr);
  const mo = Number(moStr);

  const fmt = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`;
  const shiftMonths = (y: number, m: number, delta: number) => {
    const total = y * 12 + (m - 1) + delta;
    const ny = Math.floor(total / 12);
    const nm = (total % 12) + 1;
    return fmt(ny, nm);
  };

  switch (horizon) {
    case 'MTD':
      return [selectedPeriod];
    case 'QTD': {
      const qStart = Math.floor((mo - 1) / 3) * 3 + 1;
      const out: string[] = [];
      for (let m = qStart; m <= mo; m++) out.push(fmt(yr, m));
      return out;
    }
    case 'YTD': {
      const out: string[] = [];
      for (let m = 1; m <= mo; m++) out.push(fmt(yr, m));
      return out;
    }
    case 'FY': {
      const out: string[] = [];
      for (let m = 1; m <= 12; m++) out.push(fmt(yr, m));
      return out;
    }
    case 'R3M':
      return [shiftMonths(yr, mo, -2), shiftMonths(yr, mo, -1), selectedPeriod];
    case 'R6M': {
      const out: string[] = [];
      for (let i = -5; i <= 0; i++) out.push(shiftMonths(yr, mo, i));
      return out;
    }
    case 'R12M': {
      const out: string[] = [];
      for (let i = -11; i <= 0; i++) out.push(shiftMonths(yr, mo, i));
      return out;
    }
  }
}

export function getPriorYearPeriods(periods: string[]): string[] {
  return periods.map((p) => {
    const [y, m] = p.split('-');
    return `${Number(y) - 1}-${m}`;
  });
}

export function aggregatePnl(
  records: FinancialRecord[],
  periods: Set<string>,
  scenarioIds: string[],
  marketId = 'ALL',
  departmentId = 'ALL',
  useConstantCurrency = false,
  budgetFxMap?: Map<string, number>
): PnlSummary {
  const sums: Record<string, number> = {};
  const scenSet = new Set(scenarioIds);

  for (const r of records) {
    if (!periods.has(r.period)) continue;
    if (!scenSet.has(r.scenario_id)) continue;
    if (marketId !== 'ALL' && r.market_id !== marketId) continue;
    if (departmentId !== 'ALL' && r.department_id !== departmentId) continue;

    let val = r.amount_inr;
    if (useConstantCurrency && budgetFxMap) {
      const budFx = budgetFxMap.get(`${r.period}|${r.local_currency}`);
      if (budFx) {
        val = r.amount_local * budFx;
      }
    }
    sums[r.account_id] = (sums[r.account_id] ?? 0) + val;
  }

  const grossSales = sums['ACC-4010'] ?? 0;
  const salesReturns = sums['ACC-4110'] ?? 0;
  const tradeDiscounts = sums['ACC-4120'] ?? 0;
  const promoDiscounts = sums['ACC-4130'] ?? 0;
  const customerRebates = sums['ACC-4140'] ?? 0;
  const totalDeductions = salesReturns + tradeDiscounts + promoDiscounts + customerRebates;
  const netRevenue = grossSales - totalDeductions;

  const cogs = sums['ACC-5010'] ?? 0;
  const grossProfit = netRevenue - cogs;

  const sellingExp = sums['ACC-6100'] ?? 0;
  const marketingExp = sums['ACC-6200'] ?? 0;
  const distributionExp = sums['ACC-6300'] ?? 0;
  const employeeExp = sums['ACC-6400'] ?? 0;
  const adminExp = sums['ACC-6500'] ?? 0;
  const techExp = sums['ACC-6600'] ?? 0;
  const otherOpex = sums['ACC-6700'] ?? 0;
  const totalOpex =
    sellingExp + marketingExp + distributionExp + employeeExp + adminExp + techExp + otherOpex;

  const ebitda = grossProfit - totalOpex;
  const da = sums['ACC-7010'] ?? 0;
  const ebit = ebitda - da;
  const nonOpIncome = sums['ACC-8010'] ?? 0;
  const financeCosts = sums['ACC-8110'] ?? 0;
  const pbt = ebit + nonOpIncome - financeCosts;
  const taxExpense = sums['ACC-9010'] ?? 0;
  const netIncome = pbt - taxExpense;

  const pct = (num: number, den: number) => {
    const r = safeDivide(num, den);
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
