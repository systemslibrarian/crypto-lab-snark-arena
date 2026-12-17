import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [1280, 380, 320]) {
  test(`proof mechanics disclose small-witness inference at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto('.');
    await expect(page.locator('#rp-x')).toHaveAttribute('min', '0');
    await expect(page.locator('#rp-x')).toHaveAttribute('max', '20');
    await expect(page.locator('#realproof .hint').filter({ hasText: 'public output identifies x' })).toBeVisible();
    await expect(page.locator('#rp-range-scope')).toContainText('has no constraint for the range 0–20');
    await expect(page.locator('#rp-range-scope')).toContainText('out = 5 comes from x = 0');
    await expect(page.locator('#play-verdict')).toContainText('public statement already identifies x');
    const generate = page.locator('#rp-prove');
    await generate.focus();
    await page.keyboard.press('Enter');
    const out = page.locator('#rp-out');
    await expect(out).toContainText('Proof generated in', { timeout: 90_000 });
    await expect(out).toContainText('Verification pending');
    await expect(out).not.toHaveClass(/cb-ok/);
    await expect(out).toContainText('out = 35');
    await expect(out).toContainText('public output identifies x');
    await expect(out).not.toContainText('x stays secret');
    await expect(generate).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#rp-verify')).toBeFocused();
    await page.locator('#rp-verify').click();
    await expect(out).toContainText('groth16.verify → true', { timeout: 60_000 });
    await expect(out).toHaveClass(/cb-ok/);
    await expect(out).toContainText('public output still identifies x');
    if (width === 380) {
      const scan = await new AxeBuilder({ page }).include('#realproof').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(scan.violations).toEqual([]);
    }

    await page.locator('#rp-x').fill('4');
    await expect(page.locator('#rp-x-val')).toHaveText('4');
    await expect(out).toContainText('Input changed. Generate a new proof');
    await expect(out).not.toContainText('groth16.verify → true');
    await expect(page.locator('#rp-verify')).toBeDisabled();
    await expect(page.locator('#rp-tamper')).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 380) {
      await page.locator('#rp-x').fill('0');
      await generate.click();
      await expect(out).toContainText('out = 5', { timeout: 90_000 });
      await page.locator('#rp-verify').click();
      await expect(out).toContainText('groth16.verify → true', { timeout: 60_000 });
    }
  });
}

test('changing the witness while proving cannot publish the stale result', async ({ page }) => {
  await page.addInitScript(() => {
    let proveCount = 0;
    Object.defineProperty(window, 'snarkjs', {
      configurable: true,
      value: {
        groth16: {
          fullProve: async ({ x }: { x: number }) => {
            if (++proveCount === 1) {
              document.body.dataset.proverState = 'waiting';
              await new Promise<void>(resolve => {
                document.addEventListener('finish-retired-proof', () => resolve(), { once: true });
              });
            }
            return {
              proof: {
                pi_a: ['1', '2', '1'],
                pi_b: [['1', '2'], ['3', '4'], ['1', '0']],
                pi_c: ['5', '6', '1'],
              },
              publicSignals: [String(x ** 3 + x + 5)],
            };
          },
          verify: async () => true,
        },
      },
    });
  });
  await page.goto('.');

  const out = page.locator('#rp-out');
  await page.locator('#rp-prove').click();
  await expect(page.locator('body')).toHaveAttribute('data-prover-state', 'waiting');
  await page.locator('#rp-x').fill('5');
  await expect(out).toContainText('Input changed. Waiting for the previous proof request to finish.');
  await expect(page.locator('#rp-prove')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#rp-verify')).toBeDisabled();

  await page.evaluate(() => document.dispatchEvent(new Event('finish-retired-proof')));
  await expect(out).toContainText('Input changed. Generate a new proof');
  await expect(out).not.toContainText('Proof generated');
  await expect(page.locator('#rp-verify')).toBeDisabled();
  await expect(page.locator('#rp-tamper')).toBeDisabled();
  await page.locator('#rp-prove').click();
  await expect(out).toContainText('out = 135');
  await expect(out).toContainText('Verification pending');
});

test('a superseded verification cannot disable the current proof controls', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'snarkjs', {
      configurable: true,
      value: {
        groth16: {
          fullProve: async ({ x }: { x: number }) => ({
            proof: { pi_a: ['1', '2', '1'], pi_b: [['1', '2'], ['3', '4'], ['1', '0']], pi_c: ['5', '6', '1'] },
            publicSignals: [String(x ** 3 + x + 5)],
          }),
          verify: () => new Promise<boolean>((resolve) => {
            document.addEventListener('finish-mock-verifier', () => resolve(false), { once: true });
          }),
        },
      },
    });
  });
  await page.route('**/zk/verification_key.json', route => route.fulfill({ json: {} }));
  await page.goto('.');
  const out = page.locator('#rp-out');
  const generate = page.locator('#rp-prove');
  await generate.click();
  await expect(out).toContainText('out = 35');
  const keyRequested = page.waitForResponse('**/zk/verification_key.json');
  await page.locator('#rp-tamper').click();
  await keyRequested;

  await page.locator('#rp-x').fill('5');
  await generate.click();
  await expect(out).toContainText('out = 135');
  await page.evaluate(async () => {
    document.dispatchEvent(new Event('finish-mock-verifier'));
    await new Promise(requestAnimationFrame);
  });
  await expect(out).toContainText('out = 135');
  await expect(page.locator('#rp-verify')).toBeEnabled();
});

test('checking a changed public output keeps keyboard focus through the verdict', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 380, height: 900 });
  await page.goto('.');
  const output = page.locator('#rp-out');
  await page.locator('#rp-prove').click();
  await expect(output).toContainText('out = 35');
  const tamper = page.locator('#rp-tamper');
  await tamper.focus();
  await page.keyboard.press('Enter');
  await expect(output).toContainText('groth16.verify → false', { timeout: 60_000 });
  await expect(output).toContainText('(36 ≠ 35)');
  await expect(output).toContainText('Whether a witness exists for that output is a separate question.');
  await expect(tamper).toBeFocused();
  await expect(tamper).toBeEnabled();
  const scan = await new AxeBuilder({ page }).include('#realproof').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
