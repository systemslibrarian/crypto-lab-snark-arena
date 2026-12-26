import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('a temporary proof-library failure can be retried without reloading', async ({ page }) => {
  await page.route('**/vendor/snarkjs.min.js', route => route.abort(), { times: 1 });
  await page.goto('.');
  const generate = page.locator('#rp-prove');
  const result = page.locator('#rp-out');
  await generate.click();
  await expect(result).toContainText('failed to load snarkjs');
  await expect(page.locator('#rp-verify')).toBeDisabled();
  await generate.click();
  await expect(result).toContainText('Proof generated in', { timeout: 25_000 });
  await expect(result).toContainText('The timer starts after snarkjs loads and covers witness generation, proving and any artifact loads during that call.');
  await expect(result).toContainText('out = 35');
  await expect(page.locator('#rp-verify')).toBeEnabled();
});

test('a temporary verification-key failure preserves the current proof for retry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.route('**/zk/verification_key.json', route => route.fulfill({
    status: 503,
    json: { message: 'Temporary test outage' },
  }), { times: 1 });
  await page.goto('.');
  const result = page.locator('#rp-out');
  const verify = page.locator('#rp-verify');
  await page.locator('#rp-prove').click();
  await expect(result).toContainText('Proof generated in', { timeout: 25_000 });
  await verify.click();
  await expect(result).toContainText('verification-key request failed (503)');
  await expect(result).not.toContainText('groth16.verify → true');
  await expect(verify).toBeEnabled();
  await verify.click();
  await expect(result).toContainText('groth16.verify → true', { timeout: 25_000 });
  await expect(result).toContainText('public output (35)');
  const scan = await new AxeBuilder({ page }).include('#realproof')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('a temporary incomplete verification key is fetched again without losing the proof', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.route('**/zk/verification_key.json', route => route.fulfill({
    status: 200,
    json: { protocol: 'groth16', curve: 'bn128', nPublic: 1 },
  }), { times: 1 });
  await page.goto('.');
  const result = page.locator('#rp-out');
  const verify = page.locator('#rp-verify');
  await page.locator('#rp-prove').click();
  await expect(result).toContainText('Proof generated in', { timeout: 20000 });
  await verify.press('Enter');
  await expect(result).toContainText('Verification error');
  await expect(result).toContainText('The proof is still available. Retry Verify');
  await expect(result).not.toContainText('groth16.verify → true');
  await expect(verify).toBeEnabled();
  await verify.press('Enter');
  await expect(result).toContainText('groth16.verify → true', { timeout: 7000 });
  await expect(result).toContainText('public output (35)');
  await expect(verify).toBeFocused();
  const scan = await new AxeBuilder({ page }).include('#realproof')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
