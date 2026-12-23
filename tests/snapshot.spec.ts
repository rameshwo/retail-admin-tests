import { test, expect } from '@playwright/test';

test.describe('ARIA Snapshot Testing', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('https://aria-snapshot.test/**', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `
          <!DOCTYPE html>
          <html lang="en">
            <head>
              <title>ARIA Snapshot Test</title>
            </head>
            <body>
              <header>
                <h1>Retail Admin Dashboard</h1>
                <nav aria-label="Main navigation">
                  <a href="/overview">Overview</a>
                  <a href="/products">Products</a>
                  <a href="/inventory">Inventory</a>
                </nav>
              </header>

              <main>
                <h2>Product Management</h2>
                <p>Manage your retail products.</p>

                <form aria-label="Product form">
                  <label for="product-name">Product name</label>
                  <input
                    id="product-name"
                    name="productName"
                    type="text"
                    value="QA Test Product"
                    required
                  />

                  <label for="product-description">Description</label>
                  <textarea
                    id="product-description"
                    name="description"
                  >Test product description</textarea>

                  <label>
                    <input type="checkbox" checked />
                    Track stock
                  </label>

                  <button type="submit">Save product</button>
                  <button type="button" disabled>Delete product</button>
                </form>
              </main>
            </body>
          </html>
        `,
      });
    });

    await page.goto('https://aria-snapshot.test/');
  });

  test('checks page headings and navigation structure', async ({ page }) => {
    await expect(page).toMatchAriaSnapshot(`
      - banner:
        - heading "Retail Admin Dashboard" [level=1]
        - navigation "Main navigation":
          - link "Overview":
            - /url: /overview
          - link "Products":
            - /url: /products
          - link "Inventory":
            - /url: /inventory
      - main:
        - heading "Product Management" [level=2]
        - paragraph: Manage your retail products.
    `);
  });

  test('checks product form accessibility structure', async ({ page }) => {
    await expect(page.getByRole('form', { name: 'Product form' }))
      .toMatchAriaSnapshot(`
        - textbox "Product name" [required]: QA Test Product
        - textbox "Description": Test product description
        - checkbox "Track stock" [checked]
        - button "Save product"
        - button "Delete product" [disabled]
      `);
  });

  test('checks the main content ARIA snapshot', async ({ page }) => {
    await expect(page.getByRole('main')).toMatchAriaSnapshot(`
      - main:
        - heading "Product Management" [level=2]
        - paragraph: Manage your retail products.
        - form "Product form":
          - textbox "Product name" [required]: QA Test Product
          - textbox "Description": Test product description
          - checkbox "Track stock" [checked]
          - button "Save product"
          - button "Delete product" [disabled]
    `);
  });

  test('checks individual locator snapshot', async ({ page }) => {
    const heading = page.getByRole('heading', {
      name: 'Product Management',
    });

    await expect(heading).toMatchAriaSnapshot(`
      - heading "Product Management" [level=2]
    `);
  });

  test('checks accessible form values and states', async ({ page }) => {
    await expect(page.getByLabel('Product name'))
      .toHaveValue('QA Test Product');

    await expect(page.getByLabel('Track stock'))
      .toBeChecked();

    await expect(page.getByRole('button', {
      name: 'Delete product',
    })).toBeDisabled();

    await expect(page.getByRole('button', {
      name: 'Save product',
    })).toBeEnabled();
  });

  test('captures the current accessibility tree', async ({ page }) => {
    const snapshot = await page.ariaSnapshot();

    expect(snapshot).toContain('Retail Admin Dashboard');
    expect(snapshot).toContain('Product Management');
    expect(snapshot).toContain('Save product');
  });
});

