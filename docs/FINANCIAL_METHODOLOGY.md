# Financial Methodology — BudgetLens

1. **Unrounded Calculation**: All intermediate aggregations use unrounded floating-point values; rounding occurs only in display formatters (`src/utils/formatters.ts`).
2. **Management P&L Hierarchy**: Gross Sales → Less Deductions (Returns, Trade Discounts, Promo Discounts, Rebates) → Net Revenue → Less COGS → Gross Profit → Less OPEX (excl. D&A) → EBITDA → Less D&A → EBIT → Non-Op Income / Finance Costs → PBT → Less Tax → Net Income.
3. **Favourability vs Arithmetic Variance**: `Variance = Actual - Budget`. For `Higher`-is-better accounts (Revenue, Profit), `> 0` is Favourable. For `Lower`-is-better accounts (COGS, Deductions, Expenses), `< 0` is Favourable.
4. **FX Consolidation**: Reported INR uses monthly average actual rates; Constant Currency uses frozen budget FX rates. Multi-market views prevent summing unconverted local currencies.
5. **Price-Volume-Mix (PVM)**: Comparable SKUs decompose operational revenue change into Volume, Mix, and Price; New SKUs and FX are isolated separately for exact reconciliation.
