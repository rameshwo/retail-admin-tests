import {
  test,
  expect,
  slowExpect,
  softExpect,
  customExpect,
  genericExpect,
} from './fixtures/assertions';

test.describe('Playwright assertion capabilities', () => {
  test('auto-retrying locator assertions', async ({ page }) => {
    await page.setContent(`
      <h1 id="heading">POSAPT QA</h1>
      <input id="name" value="Retail" />
      <button id="button" disabled>Save</button>
      <div id="status" role="status">Ready</div>
      <div id="amount" data-amount="100">100</div>
      <div id="hidden" hidden>Hidden</div>
    `);

    await expect(page.locator('#heading')).toBeAttached();
    await expect(page.locator('#heading')).toBeVisible();
    await expect(page.locator('#heading')).toHaveText('POSAPT QA');
    await expect(page.locator('#name')).toHaveValue('Retail');
    await expect(page.locator('#button')).toBeDisabled();
    await expect(page.locator('#status')).toHaveRole('status');
    await expect(page.locator('#status')).toContainText('Ready');
    await expect(page.locator('#amount')).toHaveAttribute('data-amount', '100');
    await expect(page.locator('#heading')).toHaveId('heading');
    await expect(page.locator('#heading')).toHaveCount(1);
    await expect(page.locator('#hidden')).toBeHidden();
    await expect(page.locator('#heading')).not.toContainText('Missing');
  });

  test('soft assertions continue checking', async ({ page }) => {
    await page.setContent(`
      <div id="status">Ready</div>
      <div id="message">Completed</div>
    `);

    await softExpect(page.locator('#status')).toHaveText('Ready');
    await softExpect(page.locator('#message')).toContainText('Completed');

    expect(test.info().errors).toHaveLength(0);
  });

  test('custom amount matcher', async ({ page }) => {
    await page.setContent('<div id="cart" data-amount="4"></div>');

    await customExpect(page.locator('#cart')).toHaveAmount(4);
    await customExpect(page.locator('#cart')).not.toHaveAmount(5);
  });

  test('generic custom matcher', async () => {
    genericExpect(42).toSatisfy(value => value > 40);
    genericExpect('POSAPT').toSatisfy(value => value.startsWith('POS'));
  });

  test('asymmetric and non-retrying assertions', async () => {
    const result = {
      status: 'PASS',
      count: 5,
      module: 'products',
    };

    expect(result).toEqual(
      expect.objectContaining({
        status: expect.stringMatching(/^PASS$/),
        count: expect.any(Number),
        module: expect.stringContaining('product'),
      }),
    );

    expect([1, 2, 3]).toEqual(expect.arrayContaining([1, 3]));
    expect('POSAPT').toContain('POS');
    expect(10).toBeGreaterThanOrEqual(10);
    expect(10.01).toBeCloseTo(10, 0);
    expect(result).toHaveProperty('status');
    expect(result).toMatchObject({ status: 'PASS' });
  });

  test('configured assertion timeouts', async ({ page }) => {
    await page.setContent('<div id="status">Ready</div>');

    await slowExpect(page.locator('#status')).toHaveText('Ready');
    await expect(page.locator('#status')).toBeVisible();
  });

  test('expect.poll retries until the value matches', async () => {
    let attempts = 0;

    await expect.poll(
      async () => {
        attempts++;
        return attempts >= 2 ? 200 : 100;
      },
      {
        message: 'Wait for the expected status',
        timeout: 5000,
        intervals: [100, 250, 500],
      },
    ).toBe(200);
  });

  test('expect.toPass retries an assertion block', async () => {
    let attempts = 0;

    await expect(async () => {
      attempts++;
      expect(attempts).toBeGreaterThanOrEqual(2);
    }).toPass({
      timeout: 5000,
      intervals: [100, 250, 500],
    });
  });
});


