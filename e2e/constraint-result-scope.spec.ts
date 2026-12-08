import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/zk/xor_*_verification_key.json', route => route.fulfill({ json: {} }));
  // Stub only the provider. These cases exercise presentation and focus,
  // separate from the repository's tests of the actual circuits and keys.
  await page.addInitScript(() => {
    const prime = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
    Object.defineProperty(window, 'snarkjs', {
      value: {
        groth16: {
          fullProve: async ({ a, b }: { a: string; b: string }, wasm: string) => {
            const left = BigInt(a);
            const right = BigInt(b);
            if (wasm.endsWith('xor_repaired.wasm') && (left > 1n || right > 1n)) {
              throw new Error('Assert Failed in XorRepaired');
            }
            const out = left + right - 2n * left * right;
            return { proof: {}, publicSignals: [String((out + prime) % prime), a, b] };
          },
          verify: async () => true,
        },
      },
    });
  });
});

test('constraint rejection identifies the current assignment', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('./#constraint-gap');
  const a = page.locator('#cw-a');
  const b = page.locator('#cw-b');
  const run = page.getByRole('button', { name: 'Run both real relations' });
  const result = page.locator('#cw-repaired-out');

  await a.selectOption('2');
  await b.selectOption('1');
  await run.click();
  await expect(result).toHaveAttribute('data-result', 'repaired-rejected-phantom');
  await expect(result).toContainText('For the selected inputs a = 2 and b = 1');
  await expect(result).not.toContainText('(2, 2, −4)');

  await a.selectOption('0');
  await b.selectOption('2');
  await expect(result).toContainText('Inputs changed');
  await run.click();
  await expect(result).toHaveAttribute('data-result', 'repaired-rejected-phantom');
  await expect(result).toContainText('For the selected inputs a = 0 and b = 2');
  const scan = await new AxeBuilder({ page }).include('#constraint-gap')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});

test('running the constraint comparison keeps the keyboard on its control', async ({ page }) => {
  await page.goto('./#constraint-gap');
  const run = page.getByRole('button', { name: 'Run both real relations' });
  const result = page.locator('#cw-repaired-out');
  await run.focus();
  await page.keyboard.press('Enter');
  await expect(result).toHaveAttribute('data-result', 'repaired-accepted-legitimate');
  await expect(result).toContainText('[out, a, b] = [1, 0, 1]');
  await expect(run).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Swap proof elements & verify' })).toBeFocused();
});
