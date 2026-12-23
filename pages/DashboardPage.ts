import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class DashboardPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async openDashboard(): Promise<void> {
    await this.open('/');
    await this.verifyLoaded();
  }
}
