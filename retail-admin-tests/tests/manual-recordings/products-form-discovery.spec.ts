
import { test, expect, Page } from '@playwright/test';

// POSAPT UAT: read-only module and form discovery.
// Never create, update, delete, receive, or post business data.

test.use({
  storageState: '.auth/user.json',
});

const BASE_URL = 'https://uatretailadmin.posapt.au/';

async function cancelIfVisible(page: Page) {
  const cancel = page.getByRole('button', {
    name: 'Cancel',
    exact: true,
  }).last();

  if (await cancel.isVisible().catch(() => false)) {
    await cancel.click();
  }
}

async function inspectOptionalEdit(page: Page) {
  const edit = page.getByRole('button', {
    name: 'Edit',
    exact: true,
  }).first();

  if (await edit.isVisible().catch(() => false)) {
    await edit.click();
    await cancelIfVisible(page);
  }
}

test('POSAPT complete retail admin module and form discovery - READ ONLY', async ({
  page,
}) => {
  test.setTimeout(180000);

  // --------------------------------------------------
  // 1. Open authenticated POSAPT UAT
  // --------------------------------------------------

  await page.goto(BASE_URL, {
    waitUntil: 'domcontentloaded',
  });

  await expect(page).not.toHaveURL(/\/login/);

  await expect(page.locator('body')).toBeVisible();

  console.log('START URL:', page.url());

  // --------------------------------------------------
  // 2. Products
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Products',
    exact: true,
  }).click();

  await expect(page).toHaveURL(/products/);

  await page.getByRole('button', {
    name: 'Add product',
  }).click();

  await expect(
    page.getByRole('heading', { name: /add product/i })
  ).toBeVisible();

  const productTabs = [
    'Locations',
    'Item',
    'Price',
    'Cost & suppliers',
    'Stock',
    'Industry details',
    'Batch & traceability',
    'Online & shipping',
    'Governance',
  ];

  for (const tab of productTabs) {
    const locator = page.getByRole('tab', {
      name: tab,
      exact: true,
    });

    if (await locator.isVisible().catch(() => false)) {
      await locator.click();
      console.log('PRODUCT TAB:', tab);
    }
  }

  // Leave without saving.
  await page.goBack();

  await expect(page).toHaveURL(/products/);

  // --------------------------------------------------
  // 3. Inventory
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Inventory',
    exact: true,
  }).click();

  await expect(page).toHaveURL(/inventory/);

  // Inspect adjustment form, then cancel.
  const adjustment = page.getByRole('button', {
    name: 'New adjustment',
  });

  if (await adjustment.isVisible().catch(() => false)) {
    await adjustment.click();
    await cancelIfVisible(page);
  }

  const inventoryTabs = [
    'Stock history',
    'Transfers',
    'Stocktakes',
    'Recalls',
    'Replenishment',
    'Stock levels',
  ];

  for (const tab of inventoryTabs) {
    const locator = page.getByRole('tab', {
      name: tab,
      exact: true,
    });

    if (await locator.isVisible().catch(() => false)) {
      await locator.click();
      console.log('INVENTORY TAB:', tab);
    }
  }

  // --------------------------------------------------
  // 4. Labels
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Labels & barcodes',
  }).click();

  const labelTabs = [
    'Print history',
    'Create labels',
  ];

  for (const tab of labelTabs) {
    const locator = page.getByRole('tab', {
      name: tab,
      exact: true,
    });

    if (await locator.isVisible().catch(() => false)) {
      await locator.click();
      console.log('LABEL TAB:', tab);
    }
  }

  // --------------------------------------------------
  // 5. Price changes
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Bulk sales price change',
  }).click();

  const newPriceChange = page.getByRole('button', {
    name: 'New price change',
  });

  if (await newPriceChange.isVisible().catch(() => false)) {
    await newPriceChange.click();

    // Never submit a price change.
    await cancelIfVisible(page);
  }

  // --------------------------------------------------
  // 6. Suppliers
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Suppliers',
    exact: true,
  }).click();

  const addSupplier = page.getByRole('button', {
    name: 'Add supplier',
  });

  if (await addSupplier.isVisible().catch(() => false)) {
    await addSupplier.click();

    // Never create a supplier.
    await cancelIfVisible(page);
  }

  await inspectOptionalEdit(page);

  // --------------------------------------------------
  // 7. Purchase orders
  // --------------------------------------------------

  await page.getByRole('tab', {
    name: 'Purchase orders',
  }).click();

  const newPurchaseOrder = page.getByRole('button', {
    name: 'New purchase order',
  });

  if (await newPurchaseOrder.isVisible().catch(() => false)) {
    await newPurchaseOrder.click();

    // Never create or submit a purchase order.
    await cancelIfVisible(page);
  }

  // --------------------------------------------------
  // 8. Deliveries
  // --------------------------------------------------

  await page.getByRole('tab', {
    name: 'Deliveries',
  }).click();

  const receiveWithoutOrder = page.getByRole('button', {
    name: 'Receive without an order',
  });

  if (await receiveWithoutOrder.isVisible().catch(() => false)) {
    await receiveWithoutOrder.click();

    const postToStock = page.getByRole('button', {
      name: 'Post to stock',
    });

    if (await postToStock.isVisible().catch(() => false)) {
      // Open confirmation only.
      await postToStock.click();

      const postDialog = page.getByRole('alertdialog');

      await expect(postDialog).toBeVisible();

      console.log('DELIVERY CONFIRMATION INSPECTED');

      // CRITICAL: cancel; never post stock.
      await postDialog.getByRole('button', {
        name: 'Cancel',
        exact: true,
      }).click();

      await expect(postDialog).toBeHidden();
    } else {
      await cancelIfVisible(page);
    }
  }

  // --------------------------------------------------
  // 9. Invoices
  // --------------------------------------------------

  await page.getByRole('tab', {
    name: 'Invoices',
  }).click();

  console.log('INVOICES URL:', page.url());

  console.log('INVOICES PAGE CONTENT:');

  console.log(
    await page.locator('main').innerText()
  );

  console.log(
    'Enter invoice button count:',
    await page.getByRole('button', {
      name: 'Enter invoice',
    }).count()
  );

  await expect(
    page.getByRole('heading', {
      name: /invoice/i,
    }).first()
  ).toBeVisible();

  // --------------------------------------------------
  // 10. Credit notes
  // --------------------------------------------------

  await page.getByRole('tab', {
    name: 'Credit notes',
  }).click();

  // --------------------------------------------------
  // 11. Customers
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Customers',
    exact: true,
  }).click();

  await inspectOptionalEdit(page);

  const customerTabs = [
    'Customer groups',
    'On account',
  ];

  for (const tab of customerTabs) {
    const locator = page.getByRole('tab', {
      name: tab,
      exact: true,
    });

    if (await locator.isVisible().catch(() => false)) {
      await locator.click();
      console.log('CUSTOMER TAB:', tab);
    }
  }

  // --------------------------------------------------
  // 12. Remaining POSAPT modules
  // --------------------------------------------------

  const remainingModules = [
    'Reports',
    'Promotions',
    'Loyalty',
    'Head office',
    'Integrations',
    'Payroll',
    'Settings',
  ];

  for (const moduleName of remainingModules) {
    const moduleLink = page.getByRole('link', {
      name: moduleName,
      exact: true,
    });

    await expect(moduleLink).toBeVisible({
      timeout: 10000,
    });

    await moduleLink.click();

    await expect(page.locator('body')).toBeVisible();

    console.log(
      'MODULE:',
      moduleName,
      '| URL:',
      page.url()
    );
  }

  // --------------------------------------------------
  // 13. Staff
  // --------------------------------------------------

  await page.getByRole('link', {
    name: 'Staff',
    exact: true,
  }).click();

  console.log('STAFF URL:', page.url());

  console.log('FINAL URL:', page.url());

  console.log(
    'POSAPT READ-ONLY MODULE DISCOVERY COMPLETED'
  );
});
