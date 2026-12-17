import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const routes = (
  process.env.A11Y_ROUTES || '/login'
)
  .split(',')
  .map(route => route.trim())
  .filter(Boolean);

const wcagTags = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
];

test.describe('Accessibility - WCAG 2.1 A/AA', () => {
  for (const route of routes) {
    test(`WCAG accessibility scan: ${route}`, async ({ page }, testInfo) => {
      const response = await page.goto(route, {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      });

      expect(response, `No response received for ${route}`).not.toBeNull();
      expect(
        response!.status(),
        `Unexpected HTTP status for ${route}`,
      ).toBeLessThan(400);

      await page.locator('body').waitFor({ state: 'visible' });

      const results = await new AxeBuilder({ page })
        .withTags(wcagTags)
        .analyze();

      await testInfo.attach('accessibility-scan-results', {
        body: JSON.stringify(results, null, 2),
        contentType: 'application/json',
      });

      const summary = {
        route,
        url: page.url(),
        violations: results.violations.length,
        passes: results.passes.length,
        incomplete: results.incomplete.length,
        inapplicable: results.inapplicable.length,
        violationDetails: results.violations.map(violation => ({
          id: violation.id,
          impact: violation.impact,
          description: violation.description,
          help: violation.help,
          helpUrl: violation.helpUrl,
          affectedElements: violation.nodes.map(node => ({
            target: node.target,
            failureSummary: node.failureSummary,
          })),
        })),
      };

      await testInfo.attach('accessibility-summary', {
        body: JSON.stringify(summary, null, 2),
        contentType: 'application/json',
      });

      expect(
        results.violations,
        `Accessibility violations found on ${route}: ${
          results.violations.map(v => v.id).join(', ')
        }`,
      ).toEqual([]);
    });
  }
});
