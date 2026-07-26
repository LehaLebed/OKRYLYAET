import { expect, test } from '@playwright/test';

const visualReviewEnabled = process.env.VISUAL_REGRESSION === 'true';

test.describe('design review foundations', () => {
  test.skip(!visualReviewEnabled, 'Run with VISUAL_REGRESSION=true and approved Playwright browsers to update or compare visual baselines.');

  test('design system is stable at desktop width', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await page.goto('/design-system');
    await expect(page).toHaveScreenshot('design-system-desktop.png', { fullPage: true, animations: 'disabled' });
  });

  test('configurator is stable at desktop, including selected state and help', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 });
    await page.goto('/design-system/product-configurator');
    await expect(page).toHaveScreenshot('configurator-desktop.png', { fullPage: true, animations: 'disabled' });

    const firstChoice = page.locator('.product-config-choice').first();
    await firstChoice.click();
    await expect(firstChoice).toHaveClass(/is-selected/);
    await expect(page).toHaveScreenshot('configurator-selected.png', { fullPage: true, animations: 'disabled' });

    await page.getByRole('button', { name: /Подробнее:/ }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page).toHaveScreenshot('configurator-option-help.png', { animations: 'disabled' });
  });

  test('configurator remains usable on phone width', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/design-system/product-configurator');
    await expect(page).toHaveScreenshot('configurator-mobile.png', { fullPage: true, animations: 'disabled' });
    const dimensions = await page.locator('body').evaluate((body) => ({ clientWidth: body.clientWidth, scrollWidth: body.scrollWidth }));
    expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
  });
});
