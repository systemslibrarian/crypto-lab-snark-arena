import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('changing the hypothetical proof outcome retires its previous verdict', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#semantic-outcome-heading');
  const panel = page.getByRole('region', { name: 'Does a changed execution change the answer?' });
  const select = panel.getByLabel('Recorded outcome');
  const verdict = panel.getByRole('status');
  const classify = panel.getByRole('button', { name: 'Classify outcome' });

  await classify.press('Enter');
  await expect(verdict).toHaveText('Correct result accepted: no soundness alarm');
  await select.press('ArrowDown');
  await expect(select).toBeFocused();
  await expect(verdict).toHaveText('Selection changed. Classify this outcome to see its verdict.');
  await classify.press('Enter');
  await expect(verdict).toHaveText('Soundness failure evidence: wrong result and accepted proof');

  await select.press('ArrowDown');
  await expect(verdict).toHaveText('Selection changed. Classify this outcome to see its verdict.');
  await classify.press('Enter');
  await expect(verdict).toHaveText('Completeness failure evidence under the declared relation');

  await select.press('End');
  await classify.press('Enter');
  await expect(verdict).toHaveText('Outside declared input domain');
  const scan = await new AxeBuilder({ page }).include('section[aria-labelledby="semantic-outcome-heading"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
