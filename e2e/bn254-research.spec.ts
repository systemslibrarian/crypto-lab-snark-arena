import { test, expect } from '@playwright/test';

test('BN254 note separates estimated security from proof size and correctness', async ({ page }) => {
  await page.goto('./#bn254-security');
  const note = page.locator('#bn254-security');
  await expect(note).toBeVisible();
  for (const text of ['approximately 100 bits', 'earlier cryptanalysis', 'not a new break', 'estimated attack cost', '128 bytes compressed', '256 bytes uncompressed', 'not a final standard']) {
    await expect(note).toContainText(text);
  }
  await expect(note.locator('a')).toHaveAttribute('href', 'https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-pairing-friendly-curves-16#section-1.3');
});

test('BN254 note carries the Ethereum Foundation December 2026 warning, sourced', async ({ page }) => {
  await page.goto('./#bn254-ef-warning');
  const note = page.locator('#bn254-ef-warning');
  await expect(note).toBeVisible();
  for (const text of ['6 December 2026', 'treated as insecure even against attackers using ordinary computers', 'does not describe the attack', 'names no other curve']) {
    await expect(note).toContainText(text);
  }
  await expect(note.locator('a')).toHaveAttribute('href', 'https://blog.ethereum.org/2026/12/06/bn254-security-warning');
  await expect(page.locator('#curve-status-2026-12')).toContainText('BN254 should now be treated as insecure, including against classical, non-quantum attackers.');
});
