import { expect, type Page } from '@playwright/test';

export class PortfolioPage {
  constructor(readonly page: Page) {}
  async open() { await this.page.goto('/'); }
  async expectProfile() {
    await expect(this.page.locator('#name')).toContainText('Quality is not tested in');
    await expect(this.page.locator('.hero-c-eyebrow')).toContainText('ANIRUDDHA LOKARE');
  }
  async openCase(index: number) {
    await this.page.locator('#caseStudies .case-tab').nth(index).click();
    await expect(this.page.locator('#caseStudies .case-panel.active')).toBeVisible();
  }
}
