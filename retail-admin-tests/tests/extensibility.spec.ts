import { test, expect } from './baseTest';

test('custom selector engine test', async ({ page }) => {
  await page.setContent(`
    <main>
      <div>
        <button>Save</button>
        <button>Cancel</button>
        <span>Click me</span>
      </div>
    </main>
  `);

  // Select by custom tag engine.
  const button = page.locator('tag=button');

  await expect(button).toHaveCount(2);

  // Click first button.
  await button.first().click();

  // Combine custom and built-in locators.
  await page.locator('tag=div')
    .getByText('Click me')
    .click();

  // Verify selector engine results.
  await expect(
    page.locator('tag=span')
  ).toHaveText('Click me');

  await expect(
    page.locator('tag=button')
  ).toHaveCount(2);
});
