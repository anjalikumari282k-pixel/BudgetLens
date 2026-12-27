export type CurrencyCode = 'INR' | 'USD' | 'SAR' | 'AED' | 'SGD' | 'GBP';
export type DisplayUnit = 'actual' | 'thousands' | 'lakhs' | 'millions' | 'crores';
export type ComparisonBasis = 'BUD' | 'PY';
export type TimeHorizon = 'MTD' | 'QTD' | 'YTD' | 'FY' | 'R3M' | 'R6M' | 'R12M';
export type Favourability = 'Favourable' | 'Unfavourable' | 'Neutral';
export type Materiality = 'Critical' | 'High' | 'Moderate' | 'Low' | 'Unbudgeted';

export interface DimMarket {
  market_id: string;
  market_name: string;
  region: string;
  country: string;
  local_currency: CurrencyCode;
  reporting_currency: CurrencyCode;
}

export interface DimProduct {
  product_id: string;
  product_name: string;
  brand: string;
  category: string;
  pack_size: string;
  standard_price: number;
  standard_cost: number;
  launch_date: string;
  product_status: string;
}

export interface DimCustomer {
  customer_id: string;
  customer_name: string;
  market_id: string;
  channel: string;
  customer_segment: string;
  payment_terms: string;
  credit_limit: number;
}

export interface DimDepartment {
  department_id: string;
  department_name: string;
  function: string;
  department_owner: string;
}

export interface DimCostCenter {
  cost_center_id: string;
  cost_center_name: string;
  department_id: string;
  market_id: string;
  responsible_manager: string;
}

export interface DimAccount {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  account_group: string;
  pnl_category: string;
  normal_balance: string;
  reporting_sign: number;
  favourable_direction: 'Higher' | 'Lower';
  fixed_or_variable: 'Fixed' | 'Variable';
  controllable_flag: boolean;
}

export interface DimDate {
  date_id: number;
  calendar_date: string;
  month: number;
  month_name: string;
  quarter: string;
  fiscal_year: number;
  fiscal_period: string;
  fiscal_quarter: string;
  is_closed_period: boolean;
  is_actual_period: boolean;
}

export interface FinancialRecord {
  period: string;
  market_id: string;
  department_id: string;
  cost_center_id: string;
  account_id: string;
  scenario_id: string;
  local_currency: CurrencyCode;
  amount_local: number;
  exchange_rate: number;
  amount_inr: number;
}

export interface SalesProductRecord {
  period: string;
  market_id: string;
  product_id: string;
  scenario_id: string;
  local_currency: CurrencyCode;
  quantity: number;
  gross_sales: number;
  sales_returns: number;
  standard_discount: number;
  promotional_discount: number;
  rebate_amount: number;
  net_sales: number;
  manufacturing_cost: number;
  distribution_cost: number;
  gross_sales_inr: number;
  net_sales_inr: number;
  cogs_inr: number;
  dist_cost_inr: number;
  deductions_inr: number;
}

export interface SalesCustomerRecord {
  period: string;
  market_id: string;
  customer_id: string;
  sales_channel: string;
  scenario_id: string;
  local_currency: CurrencyCode;
  quantity: number;
  gross_sales: number;
  sales_returns: number;
  standard_discount: number;
  promotional_discount: number;
  rebate_amount: number;
  net_sales: number;
  manufacturing_cost: number;
  distribution_cost: number;
  gross_sales_inr: number;
  net_sales_inr: number;
  cogs_inr: number;
  dist_cost_inr: number;
  deductions_inr: number;
}

export interface HeadcountRecord {
  period: string;
  department_id: string;
  market_id: string;
  opening_headcount: number;
  new_hires: number;
  exits: number;
  closing_headcount: number;
  average_headcount: number;
  average_salary: number;
  employee_benefits: number;
  payroll_cost: number;
  local_currency: CurrencyCode;
  exchange_rate: number;
  payroll_cost_inr: number;
  scenario_id: string;
}

export interface TradeSpendRecord {
  promotion_id: string;
  customer_id: string;
  product_id: string;
  market_id: string;
  period: string;
  activity_type: string;
  planned_spend: number;
  actual_spend: number;
  committed_spend: number;
  approved_budget: number;
  accrued_amount: number;
  claim_amount: number;
  local_currency: CurrencyCode;
  actual_spend_inr: number;
  scenario_id: string;
}

export interface FxRateRecord {
  period: string;
  source_currency: CurrencyCode;
  target_currency: CurrencyCode;
  actual_average_rate: number;
  budget_rate: number;
  forecast_rate: number;
}

export interface ForecastSnapshotRecord {
  forecast_id: string;
  forecast_version: string;
  forecast_creation_date: string;
  target_period: string;
  market_id: string;
  account_id: string;
  department_id: string;
  forecast_amount: number;
  forecast_method: string;
  scenario_id: string;
}

export interface BusinessEventRecord {
  event_id: string;
  event_date: string;
  event_type: string;
  market_id: string;
  product_id: string;
  department_id: string;
  event_description: string;
  expected_financial_impact: number;
  evidence_reference: string;
}

export interface DataQualityCheck {
  check: string;
  status: 'PASS' | 'FAIL';
  detail: string;
}

export interface PnlSummary {
  grossSales: number;
  salesReturns: number;
  tradeDiscounts: number;
  promoDiscounts: number;
  customerRebates: number;
  totalDeductions: number;
  netRevenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number | null;
  sellingExp: number;
  marketingExp: number;
  distributionExp: number;
  employeeExp: number;
  adminExp: number;
  techExp: number;
  otherOpex: number;
  totalOpex: number;
  opexPctRev: number | null;
  ebitda: number;
  ebitdaMarginPct: number | null;
  da: number;
  ebit: number;
  operatingMarginPct: number | null;
  nonOpIncome: number;
  financeCosts: number;
  pbt: number;
  taxExpense: number;
  effectiveTaxRate: number | null;
  netIncome: number;
  netMarginPct: number | null;
}

export interface MaterialityThresholds {
  criticalPct: number;
  criticalAmtInr: number;
  highPct: number;
  highAmtInr: number;
  moderatePct: number;
  moderateAmtInr: number;
}
