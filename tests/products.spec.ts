import { test, expect } from '@playwright/test';

test('Products - enter product name and verify Save button', async ({ page }) => {
  // Open Products page
  await page.goto('/products');

  // Open Add product form
  await page.getByRole('button', { name: /add product/i }).click();

  // Wait for the actual Product name field
  const productName = page.getByLabel('Product name');
  await expect(productName).toBeVisible();

  // Enter product name
  await productName.fill('QA Test Product');

  // Verify entered value
  await expect(productName).toHaveValue('QA Test Product');

  // Verify Save button
  await expect(
    page.getByRole('button', { name: 'Save', exact: true })
  ).toBeVisible();
});
