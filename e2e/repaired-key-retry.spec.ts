import { expect, test } from '@playwright/test';

test('a temporary repaired-key outage preserves the completed baseline check', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('**/zk/xor_repaired_verification_key.json', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('.');
  await page.locator('#cw-a').selectOption('1');
  await page.locator('#cw-b').selectOption('0');

  const run = page.locator('#cw-run');
  const baseline = page.locator('#cw-weak-out');
  const repaired = page.locator('#cw-repaired-out');
  await run.click();
  await expect(run).toBeEnabled({ timeout: 45_000 });
  await expect(baseline).toHaveAttribute('data-result', 'weak-accepted-legitimate');
  await expect(baseline).toContainText('[out, a, b] = [1, 1, 0]');
  await expect(repaired).toHaveAttribute('data-result', 'repaired-backend-error');
  await expect(repaired).toContainText('no security conclusion');
  await expect(repaired).not.toContainText('groth16.verify → true');

  await run.click();
  await expect(repaired).toHaveAttribute('data-result', 'repaired-accepted-legitimate', { timeout: 45_000 });
  await expect(repaired).toContainText('[out, a, b] = [1, 1, 0]');
});
