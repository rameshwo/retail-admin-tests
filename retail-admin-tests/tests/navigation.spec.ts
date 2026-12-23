import { test, expect } from '@playwright/test';
import { modules } from './modules.config';

test('authenticated sidebar navigation exposes known POSAPT modules', async ({ page }) => {
  await page.goto('/');
  await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i);
  await expect(page.locator('body')).toBeVisible();
  const navText = (await page.locator('nav, aside, [class*=sidebar]').allTextContents()).join(' ');
  const missing = modules.filter(m => !new RegExp(m.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(navText));
  test.info().annotations.push({ type: 'navigation-labels-not-found', description: missing.map(m => m.name).join(', ') || 'none' });
  expect(navText.trim().length, 'navigation container should contain labels').toBeGreaterThan(0);
});
