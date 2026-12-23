import { expect, Page } from '@playwright/test';

export class BasePage {
  constructor(protected readonly page: Page) {}

  async open(path: string) {
    await this.page.goto(path);
    await expect(this.page.locator('body')).toBeVisible();
  }

  async verifyLoaded() {
    await expect(this.page).not.toHaveURL(/\/login(?:[/?#]|$)/i);
    await expect(this.page.locator('body')).toBeVisible();
  }
}
