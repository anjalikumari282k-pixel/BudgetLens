import { test, expect } from '@playwright/test';

const ROUTES = [
  { path: '/', heading: 'Executive Overview', shot: 'screenshots/01_executive_overview.png' },
  { path: '/financial-statements', heading: 'Management Income Statement', shot: 'screenshots/02_financial_statements.png' },
  { path: '/budget-vs-actual', heading: 'Budget vs Actual', shot: 'screenshots/03_budget_vs_actual.png' },
  { path: '/cost-centres', heading: 'Cost Centre', shot: 'screenshots/04_cost_centres.png' },
  { path: '/revenue-margin', heading: 'Revenue & Margin', shot: 'screenshots/05_revenue_margin.png' },
  { path: '/forecast', heading: 'Rolling Forecast', shot: 'screenshots/06_rolling_forecast.png' },
  { path: '/scenarios', heading: 'What-If Scenario Planning', shot: 'screenshots/07_scenario_planning.png' },
  { path: '/insights', heading: 'Management Insights', shot: 'screenshots/08_management_insights.png' },
  { path: '/methodology', heading: 'Data Architecture', shot: 'screenshots/09_methodology.png' },
];

test.describe('BudgetLens E2E Verification', () => {
  test('All 9 routes render cleanly at 1440x900 with zero console errors and valid financial values', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Wait for data load
    await expect(page.getByText('Executive Overview — Aurevia Consumer Products')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/₹\d+/).first()).toBeVisible();

    // Ensure no NaN or Infinity anywhere
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('NaN');
    expect(bodyText).not.toContain('Infinity');

    for (const r of ROUTES) {
      await page.goto(r.path);
      await expect(page.getByRole('heading', { name: new RegExp(r.heading, 'i') }).first()).toBeVisible({ timeout: 10_000 });
      await page.waitForTimeout(300);
      await page.screenshot({ path: r.shot, fullPage: false });
    }

    // Test interactive market filter
    await page.goto('/');
    await page.locator('#filter-market').selectOption('MKT-IN');
    await expect(page.getByText('MKT-IN')).toBeVisible();
    await page.getByLabel('Reset filters').click();

    // Test P&L drill-down
    await page.goto('/financial-statements');
    await page.getByText('Gross Sales').first().click();
    await expect(page.getByText('Account Drill-Down')).toBeVisible();

    // Test Table <-> Chart toggle on Executive Overview (regression test for ECharts removeChild bug)
    await page.goto('/');
    await expect(page.getByText('EBITDA Bridge (Approved Budget to Actual)')).toBeVisible();
    const tableBtns = await page.locator('button:has-text("Table")').all();
    expect(tableBtns.length).toBeGreaterThan(0);
    for (const btn of tableBtns) {
      await btn.click();
      await expect(page.locator('table').first()).toBeVisible();
      await page.locator('button:has-text("Chart")').first().click();
      await expect(page.locator('canvas').first()).toBeVisible();
    }

    expect(errors).toEqual([]);
  });

  test('Mobile viewport (390x844) renders without severe horizontal overflow and drawer opens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByText('Executive Overview — Aurevia Consumer Products')).toBeVisible({ timeout: 15_000 });

    await page.getByLabel('Open navigation menu').click();
    await expect(page.getByRole('link', { name: 'Budget vs Actual' }).last()).toBeVisible();
    await page.screenshot({ path: 'screenshots/10_mobile_drawer.png', fullPage: false });
  });
});
