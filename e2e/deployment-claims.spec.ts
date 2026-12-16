import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the setup lesson distinguishes shared and circuit-specific phases', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./');
  const description = page.locator('meta[name="description"]');
  await expect(description).toHaveAttribute('content', /verify a Groth16 proof.*compare PLONK conceptually.*small-field arithmetic/);
  await expect(page.locator('#ex3-title')).toHaveText('PLONK: Universal Trusted Setup');
  const setup = page.locator('#exhibit-5 .prose');
  await expect(setup).toContainText('checking the update chain');
  await expect(setup).toContainText('each required phase');
  await expect(setup).toContainText('phase 1 can supply shared parameters to multiple circuits');
  await expect(setup).toContainText('Phase 2 specializes the parameters to one circuit');
  await expect(setup.getByRole('link', { name: /Powers of Tau report/ })).toHaveAttribute(
    'href', 'https://zfnd.org/conclusion-of-the-powers-of-tau-ceremony/',
  );
  const { violations } = await new AxeBuilder({ page }).include('#exhibit-5 .prose')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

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

test('the format comparison separates proof equations from circuit tooling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./#exhibit-4');
  const comparison = page.getByRole('table', { name: 'Comparison of Groth16 and PLONK proving systems' });
  const equations = comparison.getByRole('row', { name: /How the circuit becomes equations/ });
  await expect(equations.getByRole('cell')).toHaveText([
    'Multiplication constraints encoded as a quadratic arithmetic program (QAP)',
    'Arithmetic gate equations and permutation constraints that connect their wires',
  ]);
  await expect(comparison.getByRole('row', { name: /Setup type/ })).toContainText('supported degree bound');
  await expect(page.locator('#exhibit-4 .decision-tree')).toContainText('Halo2 is a separate PLONK-style implementation');

  const { violations } = await new AxeBuilder({ page }).include('#exhibit-4')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});
