import { Page, Locator, expect } from '@playwright/test';

export const ADD_BTN = /^\s*(\+\s*)?(add|create|new)\b/i;
export const SAVE_BTN = /save|submit|create|add/i;
export const UPDATE_BTN = /update|save/i;

/** Fill a field by label, placeholder, or name attribute. */
export async function fillField(page: Page, key: string, value: string) {
  const candidates: Locator[] = [
    page.getByLabel(key, { exact: false }),
    page.getByPlaceholder(new RegExp(key, 'i')),
    page.locator(`[name*="${key}" i]`),
  ];
  for (const c of candidates) {
    if (await c.count()) {
      const el = c.first();
      const tag = await el.evaluate(e => e.tagName.toLowerCase());
      if (tag === 'select') await el.selectOption({ label: value }).catch(() => el.selectOption(value));
      else await el.fill(value);
      return;
    }
  }
  throw new Error(`Field not found: "${key}"`);
}

export async function fillForm(page: Page, data: Record<string, string>) {
  for (const [k, v] of Object.entries(data)) await fillField(page, k, v);
}

export async function expectToast(page: Page, re: RegExp) {
  await expect(page.getByText(re).first()).toBeVisible({ timeout: 15_000 });
}

export function rowFor(page: Page, text: string) {
  return page.getByRole('row').filter({ hasText: text }).first();
}

/** Click a row action (edit/delete/view); falls back to a kebab/more menu. */
export async function rowAction(page: Page, row: Locator, action: RegExp) {
  const direct = row.getByRole('button', { name: action }).or(row.getByRole('link', { name: action })).or(row.locator(`[title*="${action.source.replace(/\W/g, '')}" i], [aria-label*="${action.source.replace(/\W/g, '')}" i]`));
  if (await direct.count()) { await direct.first().click(); return; }
  await row.getByRole('button', { name: /more|actions|menu|\.\.\./i }).first().click();
  await page.getByRole('menuitem', { name: action }).click();
}

export function slug(s: string) {
  return s.replace(/https?:\/\/[^/]+/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home';
}
