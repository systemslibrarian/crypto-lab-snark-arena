import { expect, test } from '@playwright/test';

for (const width of [390, 1280]) {
  test(`skip to content focuses the SNARK Arena lesson at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('./');
    const main = page.getByRole('main');
    await expect(main).toBeVisible();
    const skip = page.getByRole('link', { name: 'Skip to content', exact: true });
    await expect(skip).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(main).toBeFocused();
    await expect(page).toHaveURL(/#main-content$/);
    await page.keyboard.press('Tab');
    await expect.poll(() => main.evaluate(element => element.contains(document.activeElement))).toBe(true);
  });
}
