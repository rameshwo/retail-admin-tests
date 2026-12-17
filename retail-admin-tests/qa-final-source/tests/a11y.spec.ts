import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Fixed route list: never read modules.json while tests are running.
const routes = [
  '/',
  '/sales',
  '/products',
  '/inventory',
  '/labels',
  '/price-changes',
  '/suppliers',
  '/customers',
  '/loyalty',
  '/promotions',
  '/reports',
  '/head-office',
  '/integrations',
  '/payroll',
  '/migration',
  '/staffs',
  '/settings',
];

for (const route of routes) {
  test(`accessibility audit: ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('body')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    const seriousOrCritical = results.violations.filter(
      violation =>
        violation.impact === 'serious' ||
        violation.impact === 'critical'
    );

    for (const violation of seriousOrCritical) {
      console.error(
        `ACCESSIBILITY: ${route} | ${violation.id} | ${violation.help} | affected elements: ${violation.nodes.length}`
      );

      for (const node of violation.nodes) {
        console.error(`  Selector: ${node.target.join(', ')}`);
        console.error(`  Issue: ${node.failureSummary || 'No additional details'}`);
      }
    }

    expect(
      seriousOrCritical.map(
        violation =>
          `${violation.id}: ${violation.help} (${violation.nodes.length})`
      ),
      `Serious or critical accessibility violations on ${route}`
    ).toEqual([]);
  });
}
