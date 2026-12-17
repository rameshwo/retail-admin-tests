
import { test, expect } from '@playwright/test';

test.describe('JavaScript Evaluation', () => {
  test('reads browser document URL', async ({ page }) => {
    await page.goto('about:blank');

    const href = await page.evaluate(() => document.location.href);

    expect(href).toContain('about:blank');
  });

  test('passes primitive arguments into browser context', async ({ page }) => {
    const result = await page.evaluate(value => value * 2, 21);

    expect(result).toBe(42);
  });

  test('passes arrays into browser context', async ({ page }) => {
    const result = await page.evaluate(items => items.length, [1, 2, 3]);

    expect(result).toBe(3);
  });

  test('passes objects into browser context', async ({ page }) => {
    const result = await page.evaluate(data => data.name, {
      name: 'POSAPT QA'
    });

    expect(result).toBe('POSAPT QA');
  });

  test('passes destructured arguments', async ({ page }) => {
    const result = await page.evaluate(
      ({ first, second }) => first + second,
      { first: 10, second: 20 }
    );

    expect(result).toBe(30);
  });

  test('waits for asynchronous evaluation', async ({ page }) => {
    await page.goto('about:blank');

    const result = await page.evaluate(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
      return 'Completed';
    });

    expect(result).toBe('Completed');
  });

  test('returns browser DOM information', async ({ page }) => {
    await page.setContent('<h1>POSAPT QA</h1>');

    const heading = await page.evaluate(() => ({
      text: document.querySelector('h1')?.textContent,
      title: document.title
    }));

    expect(heading.text).toBe('POSAPT QA');
  });

  test('passes JSON data without relying on Node variables', async ({ page }) => {
    const testData = {
      product: 'QA Product',
      quantity: 5
    };

    const result = await page.evaluate(data => ({
      name: data.product,
      quantity: data.quantity
    }), testData);

    expect(result).toEqual({
      name: 'QA Product',
      quantity: 5
    });
  });

  test('executes init script before page application script', async ({ page }) => {
    await page.addInitScript(value => {
      Math.random = () => value;
    }, 0.5);

    await page.goto('about:blank');

    const result = await page.evaluate(() => Math.random());

    expect(result).toBe(0.5);
  });

  test('does not leak Node.js variables into browser scope', async ({ page }) => {
    const secretName = 'nodeOnlyVariable';

    await page.goto('about:blank');

    const result = await page.evaluate(name => ({
      exists: name in window
    }), secretName);

    expect(result.exists).toBe(false);
  });
});
