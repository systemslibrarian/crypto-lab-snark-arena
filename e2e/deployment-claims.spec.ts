import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('deployment cards separate proof statements from application policy', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./#exhibit-6');

  const deployments = page.locator('#exhibit-6');
  const sapling = deployments.getByRole('article').filter({ hasText: 'Zcash Sapling (Groth16)' });
  await expect(sapling).toContainText('Orchard uses Halo 2 for Action descriptions');
  await expect(sapling).toContainText('192 bytes per proof');
  await expect(sapling.getByRole('link', { name: /Zcash protocol specification/ }))
    .toHaveAttribute('href', /zips\.z\.cash/);

  const membership = deployments.getByRole('article').filter({ hasText: 'Anonymous membership and voting' });
  await expect(membership).toContainText('the nullifier to reject a repeat submission in that scope');
  await expect(membership).toContainText('One vote per person additionally depends on how the group admits members');
  await expect(membership).toContainText('uniqueness per account');
  const axe = await new AxeBuilder({ page })
    .include('#exhibit-6')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
});
