import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('ordinary proof rejection reports no failed check and a prover error stays literal', async ({ page }) => {
  await page.goto('.');
  const result = page.locator('#rp-out');
  const prove = page.locator('#rp-prove');
  const verify = page.locator('#rp-verify');
  await page.locator('#rp-x').fill('4');
  await prove.press('Enter');
  await expect(result).toContainText('out = 73', { timeout: 25_000 });
  await page.evaluate(() => {
    const host = window as unknown as { snarkjs: { groth16: { verify: () => Promise<boolean> } } };
    const original = host.snarkjs;
    host.snarkjs = { ...original, groth16: { ...original.groth16, verify: async () => {
      host.snarkjs = original;
      return false;
    } } };
  });
  await verify.press('Enter');
  await expect(result).toContainText('groth16.verify → false');
  await expect(result).toContainText('This result does not identify which check failed');
  await expect(result).not.toContainText('The verifier checked the pairing equation');
  await expect(verify).toBeFocused();
  await verify.press('Enter');
  await expect(result).toContainText('groth16.verify → true', { timeout: 25_000 });
  await expect(result).toContainText('public output (73)');

  await page.evaluate(() => {
    const host = window as unknown as { snarkjs: { groth16: { fullProve: () => Promise<unknown> } } };
    const original = host.snarkjs;
    host.snarkjs = { ...original, groth16: { ...original.groth16, fullProve: async () => {
      host.snarkjs = original;
      throw new Error('Expected <artifact> to load');
    } } };
  });
  await prove.press('Enter');
  await expect(result).toContainText('Expected <artifact> to load');
  await expect(result.locator('artifact')).toHaveCount(0);
  await expect(verify).toBeDisabled();
  const scan = await new AxeBuilder({ page }).include('#realproof')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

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
