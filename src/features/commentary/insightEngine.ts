import {
  CurrencyCode,
  DimAccount,
  DimDepartment,
  DimMarket,
  DimProduct,
  DisplayUnit,
  FinancialRecord,
  PnlSummary,
  SalesProductRecord,
} from '../../types/financial';
import { formatBps, formatMoney, formatPercent } from '../../utils/formatters';
import { computeMarginBps } from '../financial-engine/variance';

export interface ManagementInsight {
  id: string;
  title: string;
  severity: 'Critical' | 'High' | 'Moderate' | 'Info';
  impactInr: number;
  periodLabel: string;
  supportingMetric: string;
  evidence: string;
  possibleExplanation: string;
  recommendedAction: string;
  targetRoute: string;
  sourceLabel: 'Rule-based financial analysis';
}

export function generateDeterministicInsights(params: {
  actualPnl: PnlSummary;
  budgetPnl: PnlSummary;
  priorYearPnl: PnlSummary;
  financials: FinancialRecord[];
  salesByProduct: SalesProductRecord[];
  accounts: DimAccount[];
  departments: DimDepartment[];
  markets: DimMarket[];
  products: DimProduct[];
  periodSet: Set<string>;
  periodLabel: string;
  currency: CurrencyCode;
  unit: DisplayUnit;
  fxRate: number;
}): ManagementInsight[] {
  const {
    actualPnl,
    budgetPnl,
    financials,
    salesByProduct,
    departments,
    markets,
    products,
    periodSet,
    periodLabel,
    currency,
    unit,
    fxRate,
  } = params;

  const insights: ManagementInsight[] = [];

  // 1. EBITDA Variance
  const ebitdaVar = actualPnl.ebitda - budgetPnl.ebitda;
  const ebitdaVarPct =
    budgetPnl.ebitda !== 0 ? (ebitdaVar / Math.abs(budgetPnl.ebitda)) * 100 : null;
  if (Math.abs(ebitdaVar) > 1_000_000) {
    insights.push({
      id: 'INS-EBITDA',
      title: ebitdaVar < 0 ? 'EBITDA Trailing Approved Budget' : 'EBITDA Ahead of Approved Budget',
      severity: ebitdaVar < -20_000_000 ? 'Critical' : ebitdaVar < 0 ? 'High' : 'Info',
      impactInr: Math.abs(ebitdaVar),
      periodLabel,
      supportingMetric: `${formatMoney(actualPnl.ebitda, currency, unit, fxRate)} vs ${formatMoney(budgetPnl.ebitda, currency, unit, fxRate)} (${formatPercent(ebitdaVarPct, 1, true)})`,
      evidence: `Gross margin moved ${formatBps(computeMarginBps(actualPnl.grossMarginPct, budgetPnl.grossMarginPct))} while total OPEX was ${formatMoney(actualPnl.totalOpex - budgetPnl.totalOpex, currency, unit, fxRate)} vs budget.`,
      possibleExplanation: 'Possible cause: higher input costs and distribution/promotional spend outpaced top-line revenue gains.',
      recommendedAction: 'Prioritize supplier cost pass-through in Biscuits & Chocolate and tighten promotional discount guardrails.',
      targetRoute: '/budget-vs-actual',
      sourceLabel: 'Rule-based financial analysis',
    });
  }

  // 2. Gross Margin Compression by Category
  const catAct = new Map<string, { rev: number; cogs: number }>();
  const catBud = new Map<string, { rev: number; cogs: number }>();
  const prodCat = new Map(products.map((p) => [p.product_id, p.category]));
  for (const s of salesByProduct) {
    if (!periodSet.has(s.period)) continue;
    const cat = prodCat.get(s.product_id) ?? 'Other';
    if (s.scenario_id === 'ACT' || s.scenario_id === 'FCST') {
      const cur = catAct.get(cat) ?? { rev: 0, cogs: 0 };
      cur.rev += s.net_sales_inr;
      cur.cogs += s.cogs_inr;
      catAct.set(cat, cur);
    } else if (s.scenario_id === 'BUD') {
      const cur = catBud.get(cat) ?? { rev: 0, cogs: 0 };
      cur.rev += s.net_sales_inr;
      cur.cogs += s.cogs_inr;
      catBud.set(cat, cur);
    }
  }
  let worstCat = '';
  let worstCatBps = 0;
  let worstCatGpImpact = 0;
  for (const [cat, a] of catAct.entries()) {
    const b = catBud.get(cat);
    if (!b || a.rev <= 0 || b.rev <= 0) continue;
    const gmA = ((a.rev - a.cogs) / a.rev) * 100;
    const gmB = ((b.rev - b.cogs) / b.rev) * 100;
    const bps = (gmA - gmB) * 100;
    if (bps < worstCatBps) {
      worstCatBps = bps;
      worstCat = cat;
      worstCatGpImpact = Math.abs((gmA - gmB) / 100 * a.rev);
    }
  }
  if (worstCat && worstCatBps < -100) {
    insights.push({
      id: 'INS-GM-CAT',
      title: `Margin Compression in ${worstCat}`,
      severity: worstCatBps < -300 ? 'Critical' : 'High',
      impactInr: worstCatGpImpact,
      periodLabel,
      supportingMetric: `${formatBps(worstCatBps)} Gross Margin vs Budget`,
      evidence: `${worstCat} experienced the sharpest gross margin dilution across active categories.`,
      possibleExplanation: 'Possible cause: raw material inflation (cocoa, wheat, dairy) and higher introductory promotional discounting.',
      recommendedAction: 'Review SKU pricing tiers, renegotiate forward commodity contracts, and rebalance category mix.',
      targetRoute: '/revenue-margin',
      sourceLabel: 'Rule-based financial analysis',
    });
  }

  // 3. Department Overspending & Underspending
  const deptMap = new Map(departments.map((d) => [d.department_id, d.department_name]));
  const deptTotals = new Map<string, { act: number; bud: number }>();
  for (const r of financials) {
    if (!periodSet.has(r.period)) continue;
    if (!['ACC-6100', 'ACC-6200', 'ACC-6300', 'ACC-6400', 'ACC-6500', 'ACC-6600', 'ACC-6700'].includes(r.account_id)) continue;
    const cur = deptTotals.get(r.department_id) ?? { act: 0, bud: 0 };
    if (r.scenario_id === 'ACT' || r.scenario_id === 'FCST') cur.act += r.amount_inr;
    if (r.scenario_id === 'BUD') cur.bud += r.amount_inr;
    deptTotals.set(r.department_id, cur);
  }
  let topOverspend = { id: '', name: '', diff: 0, pct: 0 };
  let topUnderspend = { id: '', name: '', diff: 0, pct: 0 };
  for (const [did, v] of deptTotals.entries()) {
    if (v.bud <= 0) continue;
    const diff = v.act - v.bud;
    const pct = (diff / v.bud) * 100;
    const name = deptMap.get(did) ?? did;
    if (diff > topOverspend.diff) topOverspend = { id: did, name, diff, pct };
    if (diff < topUnderspend.diff) topUnderspend = { id: did, name, diff, pct };
  }
  if (topOverspend.diff > 1_000_000) {
    insights.push({
      id: 'INS-DEPT-OVER',
      title: `${topOverspend.name} Department Over Budget`,
      severity: topOverspend.pct >= 10 ? 'Critical' : 'High',
      impactInr: topOverspend.diff,
      periodLabel,
      supportingMetric: `+${formatMoney(topOverspend.diff, currency, unit, fxRate)} (+${topOverspend.pct.toFixed(1)}%)`,
      evidence: `${topOverspend.name} recorded the largest unfavourable OPEX overrun in ${periodLabel}.`,
      possibleExplanation: 'Possible cause: freight/logistics surcharges or unbudgeted campaign & vendor spend.',
      recommendedAction: 'Enforce PO approval thresholds and evaluate reallocating uncommitted funds from underspent departments.',
      targetRoute: '/cost-centres',
      sourceLabel: 'Rule-based financial analysis',
    });
  }
  if (topUnderspend.diff < -1_000_000) {
    insights.push({
      id: 'INS-DEPT-UNDER',
      title: `${topUnderspend.name} Underspend — Delivery Risk Check`,
      severity: 'Moderate',
      impactInr: Math.abs(topUnderspend.diff),
      periodLabel,
      supportingMetric: `${formatMoney(topUnderspend.diff, currency, unit, fxRate)} (${topUnderspend.pct.toFixed(1)}%)`,
      evidence: `${topUnderspend.name} is tracking below approved budget.`,
      possibleExplanation: 'Possible cause: hiring delays or deferred project milestones rather than structural efficiency.',
      recommendedAction: 'Confirm whether deferred hiring/projects create operational bottlenecks or Q4 catch-up spend.',
      targetRoute: '/cost-centres',
      sourceLabel: 'Rule-based financial analysis',
    });
  }

  // 4. Market Operational vs FX check
  const mktMap = new Map(markets.map((m) => [m.market_id, m.market_name]));
  const mktRev = new Map<string, { act: number; bud: number }>();
  for (const r of financials) {
    if (!periodSet.has(r.period)) continue;
    if (!['ACC-4010', 'ACC-4110', 'ACC-4120', 'ACC-4130', 'ACC-4140'].includes(r.account_id)) continue;
    const sign = r.account_id === 'ACC-4010' ? 1 : -1;
    const cur = mktRev.get(r.market_id) ?? { act: 0, bud: 0 };
    if (r.scenario_id === 'ACT' || r.scenario_id === 'FCST') cur.act += r.amount_inr * sign;
    if (r.scenario_id === 'BUD') cur.bud += r.amount_inr * sign;
    mktRev.set(r.market_id, cur);
  }
  for (const [mid, v] of mktRev.entries()) {
    if (v.bud > 0 && v.act < v.bud * 0.99) {
      insights.push({
        id: `INS-MKT-${mid}`,
        title: `${mktMap.get(mid) ?? mid} Revenue Below Plan`,
        severity: 'Moderate',
        impactInr: Math.abs(v.act - v.bud),
        periodLabel,
        supportingMetric: `${formatMoney(v.act - v.bud, currency, unit, fxRate)} vs Budget`,
        evidence: `${mktMap.get(mid) ?? mid} net revenue is trailing budget despite promotional activity.`,
        possibleExplanation: 'Possible cause: elevated promotional discounting and softer beverage volumes.',
        recommendedAction: 'Audit trade promotion ROI by key account before approving incremental Q4 discounts.',
        targetRoute: '/revenue-margin',
        sourceLabel: 'Rule-based financial analysis',
      });
      break;
    }
  }

  return insights.sort((a, b) => b.impactInr - a.impactInr);
}
