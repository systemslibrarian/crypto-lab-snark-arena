import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the ceremony timeline identifies the affected phase and counts contributions accurately', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./');
  const timeline = page.getByRole('heading', { name: 'Ceremony Timeline' }).locator('..');
  await expect(timeline.getByText(/six participants working in separate locations/)).toBeVisible();
  await expect(timeline.getByRole('link', { name: 'Powers of Tau' })).toHaveAttribute('href', /zfnd\.org/);
  await expect(timeline.getByText(/first 54 contributions/)).toBeVisible();
  await expect(timeline.getByText(/more than 400 participants/)).toContainText('13 July 2024');
  await expect(timeline.getByText(/141,416 contributions/)).toBeVisible();
  await expect(timeline).toContainText('Counts describe the published records.');
  const scan = await new AxeBuilder({ page }).include('#ceremony-history')
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
