import { test, expect, Page } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const EMAIL_VALID = 'qa.registration@example.test';

async function openRegistration(page: Page) {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  const signup = page.getByRole('button', {
    name: /sign\s*up|register|create (an )?account|get started/i
  }).or(
    page.getByRole('link', {
      name: /sign\s*up|register|create (an )?account|get started/i
    })
  ).first();

  if (await signup.isVisible().catch(() => false)) {
    await signup.click();
  } else {
    await page.goto('/register');
  }

  await expect(
    page.getByRole('heading', { name: /create your account/i })
  ).toBeVisible();

  await expect(
    page.getByRole('textbox', { name: /work email/i })
  ).toBeVisible();
}

test.describe('registration - email step', () => {
  test('opens the actual registration wizard', async ({ page }) => {
    await openRegistration(page);


    await expect(
      page.getByRole('button', { name: /^continue$/i })
    ).toBeVisible();
  });

  test('registration page fits the screen without horizontal overflow', async ({ page }) => {
    await openRegistration(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );

    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('work email field has an accessible name', async ({ page }) => {
    await openRegistration(page);

    const email = page.getByRole('textbox', { name: /work email/i });

    await expect(email).toBeVisible();
    await expect(email).toHaveAttribute('placeholder', 'you@company.com');
  });

  test('empty email is rejected by browser validation', async ({ page }) => {
    await openRegistration(page);

    const email = page.getByRole('textbox', { name: /work email/i });

    await email.fill('');

    const valid = await email.evaluate(
      (el: HTMLInputElement) => el.checkValidity()
    );

    expect(valid).toBe(false);
  });

  test('valid email format passes browser validation', async ({ page }) => {
    await openRegistration(page);

    const email = page.getByRole('textbox', { name: /work email/i });

    await email.fill(EMAIL_VALID);

    const valid = await email.evaluate(
      (el: HTMLInputElement) => el.checkValidity()
    );

    expect(valid).toBe(true);
  });

  test('malformed email values fail browser validation', async ({ page }) => {
    await openRegistration(page);

    const email = page.getByRole('textbox', { name: /work email/i });

    const invalidEmails = [
      'not-an-email',
      'missing-domain@',
      '@missing-local.test',
      'two@@signs.test'
    ];

    for (const value of invalidEmails) {
      await email.fill(value);

      const valid = await email.evaluate(
        (el: HTMLInputElement) => el.checkValidity()
      );

      expect(valid, `${value} should be rejected`).toBe(false);
    }
  });

  test('email step does not expose a password field prematurely', async ({ page }) => {
    await openRegistration(page);

    const visiblePasswords = page.locator(
      'input[type="password"]:visible'
    );

    expect(await visiblePasswords.count()).toBe(0);
  });

  test('email field remains on the registration step during local validation', async ({ page }) => {
    await openRegistration(page);

    const email = page.getByRole('textbox', { name: /work email/i });

    await email.fill('invalid-email');

    expect(
      await email.evaluate((el: HTMLInputElement) => el.checkValidity())
    ).toBe(false);

    await expect(
      page.getByRole('heading', { name: /create your account/i })
    ).toBeVisible();
  });
});

