import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class InventoryPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async openInventory(): Promise<void> {
    await this.open('/inventory');
    await this.verifyLoaded();
  }
}
