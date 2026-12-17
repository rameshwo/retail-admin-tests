import { test, expect } from '@playwright/test';

test.describe('Playwright JSHandle and ElementHandle', () => {

  test('create and evaluate a JSHandle', async ({ page }) => {
    await page.setContent('<main>Handle QA</main>');

    const jsHandle = await page.evaluateHandle(() => window);

    const title = await jsHandle.evaluate(
      (browserWindow: any) => browserWindow.document.querySelector('main')?.textContent
    );

    expect(title).toBe('Handle QA');

    await jsHandle.dispose();
  });

  test('create an ElementHandle and inspect properties', async ({ page }) => {
    await page.setContent(`
      <div id="box" class="highlighted"
           style="width: 100px; height: 50px">
        QA Box
      </div>
    `);

    const elementHandle = await page.waitForSelector('#box');

    expect(elementHandle).not.toBeNull();

    const boundingBox = await elementHandle!.boundingBox();

    expect(boundingBox).not.toBeNull();
    expect(boundingBox!.width).toBe(100);
    expect(boundingBox!.height).toBe(50);

    const classNames = await elementHandle!.getAttribute('class');

    expect(classNames).toContain('highlighted');

    const text = await elementHandle!.innerText();

    expect(text).toBe('QA Box');

    await elementHandle!.dispose();
  });

  test('pass JSHandle as an evaluation parameter', async ({ page }) => {
    await page.setContent('<main>Handle parameters</main>');

    const myArrayHandle = await page.evaluateHandle(() => {
      return [1];
    });

    try {
      const length = await page.evaluate(
        (array: number[]) => array.length,
        myArrayHandle
      );

      expect(length).toBe(1);

      const newLength = await page.evaluate(
        (args: { array: number[]; newElement: number }) => {
          args.array.push(args.newElement);
          return args.array.length;
        },
        {
          array: myArrayHandle,
          newElement: 2,
        }
      );

      expect(newLength).toBe(2);

      const values = await myArrayHandle.jsonValue();

      expect(values).toEqual([1, 2]);
    } finally {
      await myArrayHandle.dispose();
    }
  });

  test('read DOM properties through an ElementHandle', async ({ page }) => {
    await page.setContent(`
      <article id="content" class="qa-article">
        <h2>QA Heading</h2>
        <p>Testing DOM properties</p>
      </article>
    `);

    const handle = await page.waitForSelector('#content');

    try {
      expect(await handle!.getAttribute('class'))
        .toBe('qa-article');

      expect(await handle!.textContent())
        .toContain('QA Heading');

      expect(await handle!.innerHTML())
        .toContain('<h2>QA Heading</h2>');
    } finally {
      await handle!.dispose();
    }
  });

  test('prefer Locator for dynamic element interactions', async ({ page }) => {
    await page.setContent(`
      <button id="submit">Submit</button>
      <p id="status">Pending</p>
    `);

    const submit = page.getByRole('button', { name: 'Submit' });

    await submit.hover();
    await submit.click();

    await expect(page.locator('#status')).toHaveText('Pending');
  });

});
