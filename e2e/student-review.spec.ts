import { expect, test } from '@playwright/test';
import { scan } from './gate';

test('student review: the lesson scopes production proofs, setup, and timings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./');
  await expect(page.locator('.cl-hero-desc')).toContainText('compare PLONK conceptually');
  await expect(page.locator('#ceremony-h')).toContainText('Toy');
  await expect(page.locator('#realproof')).toContainText('independent Web Workers');
  await expect(page.locator('#exhibit-realproof .takeaway')).toContainText('work per public signal');
  await expect(page.locator('.decision-tree')).toContainText('Halo2 with KZG uses a structured reference string');
  await expect(page.locator('.decision-tree')).toContainText('Halo2 with IPA still relies on elliptic-curve assumptions');
  await page.locator('.quiz-opt[data-q="1"][data-o="1"]').click();
  await expect(page.locator('#quiz-ex-1')).toContainText('depends on that contributor running the setup honestly');
  await scan(page, 'student review at 390px');
});
