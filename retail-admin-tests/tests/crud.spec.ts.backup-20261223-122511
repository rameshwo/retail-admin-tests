import { test, expect } from '@playwright/test';
import { modules } from './modules.config';
import { ADD_BTN, SAVE_BTN, UPDATE_BTN, fillForm, expectToast, rowFor, rowAction } from './helpers';

const mutationsEnabled = false; // Existing non-product UAT entities are read-only by project policy.

for (const m of modules.filter(x => !x.skip)) {
  test.describe(`${m.name} module`, () => {
    test.describe.configure({ mode: 'serial' });
    test.skip(!mutationsEnabled, 'Non-product UI mutations are disabled by the UAT read-only policy.');

    test('list page loads with table and search', async ({ page }) => {
      await page.goto(m.path);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('table, [role=grid], [role=table]').first()).toBeVisible();
      const search = page.getByPlaceholder(/search/i).first();
      if (await search.count()) {
        await search.fill('zzzz-no-match-123');
        await page.keyboard.press('Enter');
        await page.waitForLoadState('networkidle');
      }
    });

    test('validation: empty form shows errors', async ({ page }) => {
      await page.goto(m.path);
      await page.getByRole('button', { name: ADD_BTN }).or(page.getByRole('link', { name: ADD_BTN })).first().click();
      await page.getByRole('button', { name: SAVE_BTN }).last().click();
      await expect(page.locator('[class*=error], [class*=invalid], [role=alert], .text-red-500, :invalid').first()).toBeVisible();
    });

    test('create', async ({ page }) => {
      await page.goto(m.path);
      await page.getByRole('button', { name: ADD_BTN }).or(page.getByRole('link', { name: ADD_BTN })).first().click();
      await fillForm(page, m.create);
      await page.getByRole('button', { name: SAVE_BTN }).last().click();
      await expectToast(page, /success|created|added|saved/i);
      await page.goto(m.path);
      await expect(rowFor(page, m.create[m.identity])).toBeVisible();
    });

    test('edit / update', async ({ page }) => {
      await page.goto(m.path);
      const search = page.getByPlaceholder(/search/i).first();
      if (await search.count()) { await search.fill(m.create[m.identity]); await page.keyboard.press('Enter'); await page.waitForLoadState('networkidle'); }
      await rowAction(page, rowFor(page, m.create[m.identity]), /edit/i);
      await fillForm(page, m.edit);
      await page.getByRole('button', { name: UPDATE_BTN }).last().click();
      await expectToast(page, /success|updated|saved/i);
      await page.goto(m.path);
      await expect(rowFor(page, m.edit[m.identity])).toBeVisible();
    });

    test('delete', async ({ page }) => {
      test.skip(m.canDelete === false, 'delete disabled for this module');
      await page.goto(m.path);
      const search = page.getByPlaceholder(/search/i).first();
      if (await search.count()) { await search.fill(m.edit[m.identity]); await page.keyboard.press('Enter'); await page.waitForLoadState('networkidle'); }
      await rowAction(page, rowFor(page, m.edit[m.identity]), /delete|remove/i);
      await page.getByRole('button', { name: /confirm|yes|delete|ok/i }).last().click();
      await expectToast(page, /deleted|removed|success/i);
      await expect(rowFor(page, m.edit[m.identity])).toHaveCount(0);
    });
  });
}
