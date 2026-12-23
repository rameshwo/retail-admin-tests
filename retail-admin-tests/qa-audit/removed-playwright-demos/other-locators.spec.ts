import { test, expect } from '@playwright/test';

test.describe('Playwright - Other Locators', () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(`
      <html>
        <body>
          <nav id="nav-bar">
            <a href="#home">Home</a>
            <button>Log in</button>
            <button>Sign in</button>
          </nav>

          <section id="articles">
            <article id="article-one">
              <h2>Playwright Guide</h2>
              <div class="promo">Special promotion</div>
            </article>
            <article id="article-two">
              <h2>Automation Testing</h2>
            </article>
          </section>

          <section id="visibility">
            <button style="display:none">Invisible</button>
            <button>Visible</button>
          </section>

          <section id="buy-buttons">
            <button>Buy</button>
            <button>Buy</button>
            <button>Buy</button>
          </section>

          <ul id="items">
            <li><label>Hello</label></li>
            <li><label>World</label></li>
          </ul>

          <form>
            <label for="username">Username</label>
            <input id="username" />

            <label for="password">Password</label>
            <input id="password" type="password" />

            <label for="email">Email</label>
            <input id="email" type="email" />
          </form>

          <button id="submit-button" data-testid="submit">
            Submit
          </button>

          <div id="legacy-text">Legacy locator example</div>

          <section id="selector-chain">
            <article>
              <div class="bar">
                <span class="baz">Chained selector</span>
              </div>
            </article>
          </section>

          <div id="xpath-area">
            <span class="spinner__loading">Loading</span>
            <div id="confirmation">Confirmation</div>
          </div>
        </body>
      </html>
    `);
  });

  test('CSS locator', async ({ page }) => {
    await page.locator('css=button').first().click();
    await expect(page.locator('#nav-bar button').first()).toBeVisible();
  });

  test('CSS text matching with has-text', async ({ page }) => {
    const article = page.locator('article:has-text("Playwright")');
    await expect(article).toHaveCount(1);
    await expect(article).toContainText('Playwright Guide');
  });

  test('CSS text, exact text and regex matching', async ({ page }) => {
    await expect(
      page.locator('#nav-bar :text("Home")')
    ).toHaveCount(1);

    await expect(
      page.locator('#nav-bar :text-is("Home")')
    ).toHaveCount(1);

    await expect(
      page.locator('button:text-matches("Log\\\\s*in", "i")')
    ).toHaveCount(1);
  });

  test('CSS visible selector', async ({ page }) => {
    await expect(page.locator('button:visible')).toHaveCount(3);
    await expect(page.locator('button:visible').first()).toHaveText('Log in');
  });

  test('CSS has selector', async ({ page }) => {
    const article = page.locator('article:has(div.promo)');
    await expect(article).toHaveCount(1);
    await expect(article).toHaveAttribute('id', 'article-one');
  });

  test('CSS is selector and comma-separated selectors', async ({ page }) => {
    await expect(
      page.locator('button:is(:has-text("Log in"), :has-text("Sign in"))')
    ).toHaveCount(2);

    await expect(
      page.locator('button:has-text("Log in"), button:has-text("Sign in")')
    ).toHaveCount(2);
  });

  test('nth-match selector', async ({ page }) => {
    const thirdBuyButton = page.locator(':nth-match(:text("Buy"), 3)');

    await expect(thirdBuyButton).toBeVisible();
    await expect(page.locator('button:has-text("Buy")')).toHaveCount(3);
  });

  test('nth element locator', async ({ page }) => {
    await expect(
      page.locator('button').locator('nth=0')
    ).toHaveText('Log in');

    await expect(
      page.locator('button').locator('nth=-1')
    ).toHaveText('Submit');
  });

  test('parent locator using filter', async ({ page }) => {
    const child = page.getByText('Hello');
    const parent = page.getByRole('listitem').filter({ has: child });

    await expect(parent).toHaveCount(1);
    await expect(parent).toContainText('Hello');
  });

  test('XPath locator', async ({ page }) => {
    await expect(
      page.locator('xpath=//button[@id="submit-button"]')
    ).toHaveText('Submit');

    await expect(
      page.locator('//div[@id="confirmation"]')
    ).toHaveText('Confirmation');
  });

  test('XPath union selector', async ({ page }) => {
    const result = page.locator(
      `//span[contains(@class, 'spinner__loading')]|//div[@id='confirmation']`
    );

    await expect(result).toHaveCount(2);
  });

  test('label-to-input retargeting', async ({ page }) => {
    await page.getByText('Password', { exact: true }).fill('TestPassword123');

    await expect(page.locator('#password')).toHaveValue('TestPassword123');
  });

  test('legacy text locator', async ({ page }) => {
    await expect(
      page.locator('text=Legacy locator')
    ).toBeVisible();

    await expect(
      page.locator('text="Legacy locator example"')
    ).toBeVisible();
  });

  test('id and data-testid selectors', async ({ page }) => {
    await expect(
      page.locator('id=username')
    ).toBeVisible();

    await page.locator('data-testid=submit').click();

    await expect(
      page.locator('#submit-button')
    ).toBeVisible();
  });

  test('chaining selectors', async ({ page }) => {
    const chained = page.locator(
      'css=article >> css=.bar > .baz'
    );

    await expect(chained).toHaveText('Chained selector');
  });

  test('intermediate selector match', async ({ page }) => {
    const article = page.locator(
      '*css=article >> text=Chained selector'
    );

    await expect(article).toHaveCount(1);
    await expect(article).toContainText('Chained selector');
  });
});
