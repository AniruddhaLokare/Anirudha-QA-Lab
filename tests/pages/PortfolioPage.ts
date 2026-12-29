import { expect, type Page } from '@playwright/test';

export class PortfolioPage {
  constructor(readonly page: Page) {}
  async open() { await this.page.goto('/'); }
  async expectProfile() {
    await expect(this.page.locator('#name')).toContainText('Quality is not tested in');
    await expect(this.page.locator('.hero-c-eyebrow')).toContainText('ANIRUDDHA LOKARE');
  }
}
