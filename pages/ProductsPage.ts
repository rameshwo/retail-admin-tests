import { expect, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductsPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async openProducts(): Promise<void> {
    await this.open('/products');
    await this.verifyLoaded();
  }

  async verifyProductsPage(): Promise<void> {
    await expect(this.page.locator('body')).toBeVisible();
  }
}
