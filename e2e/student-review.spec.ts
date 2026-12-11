import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the quiz distinguishes a private input from the whole R1CS wire assignment', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('.');
  const slider = page.locator('#play-x');
  await slider.focus();
  await slider.press('ArrowLeft');
  await expect(page.locator('#play-verdict')).toHaveClass(/pv-bad/);
  await slider.press('ArrowRight');
  await expect(page.locator('#play-verdict')).toHaveClass(/pv-ok/);

  const option = page.locator('#quiz-q-0').getByRole('button', { name: '[1, 3, 35, 9, 27] for [1, x, out, v₁, v₂]' });
  await option.press('Enter');
  const feedback = page.locator('#quiz-ex-0');
  await expect(feedback).toBeFocused();
  await expect(feedback).toHaveClass(/qx-ok/);
  await expect(feedback).toContainText('the public output 35, and the intermediate values x² = 9 and x³ = 27');
  await expect(slider).toHaveAccessibleName('Private input x =');
  const scan = await new AxeBuilder({ page }).include('#playground').include('#quiz-q-0')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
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
  await expect(page.locator('#quiz-score')).toBeEmpty();
  await page.locator('.quiz-opt[data-q="1"][data-o="1"]').press('Enter');
  const feedback = page.locator('#quiz-ex-1');
  await expect(feedback).toContainText('depends on that contributor running the setup honestly');
  await expect(feedback).toContainText('Evidence for any real ceremony is a separate question.');
  await expect(feedback).toBeFocused();
  await expect(page.locator('#quiz-score')).toContainText('1 / 5 answered · 1 correct');
  await page.keyboard.press('Tab');
  await expect(page.locator('.quiz-opt[data-q="2"][data-o="0"]')).toBeFocused();
  await page.keyboard.press('Enter');
  const wrongFeedback = page.locator('#quiz-ex-2');
  await expect(wrongFeedback).toBeFocused();
  await expect(wrongFeedback).toContainText('Not quite');
  await expect(wrongFeedback).toContainText('reusable within its supported degree bound');
  await expect(page.locator('#quiz-score')).toContainText('2 / 5 answered · 1 correct');
  await expect(page.locator('#quiz-q-4')).toContainText('original KZG-based PLONK');
  await scan(page, 'student review at 390px');
});

test('soundness and knowledge name different guarantees', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./');
  const definition = page.locator('#exhibit-1');
  await expect(definition).toContainText('A false statement has no valid witness.');
  await expect(definition).toContainText('checks the proof without extracting the witness');
  await expect(definition.getByRole('link', { name: 'Groth (2016), §2.2, Definitions 1–2' }))
    .toHaveAttribute('href', 'https://doi.org/10.1007/978-3-662-49896-5_11');
  const glossary = page.locator('#glossary');
  await expect(glossary).toContainText('proving a false statement');
  await expect(glossary).toContainText('Knowledge soundness');
  await expect(glossary).toContainText('The verifier does not perform the extraction.');
  await scan(page, 'soundness and knowledge definitions at 390px');
});

test('deployment cards distinguish a verifier payload from timing and a public proof from its prover', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto('./');
  const deployments = page.locator('#exhibit-6');
  const polygon = deployments.locator('article').filter({ hasText: 'Polygon zkEVM' });
  await expect(polygon).toContainText('768 bytes for the proof words');
  await expect(polygon).toContainText('Public signals and transaction framing are separate');
  await expect(polygon.getByRole('link', { name: 'rollup verifier interface' })).toHaveAttribute(
    'href', /github\.com\/agglayer\/agglayer-contracts\/blob\/main\/contracts\/interfaces\/IVerifierRollup\.sol/,
  );
  const login = deployments.locator('article').filter({ hasText: 'zkLogin' });
  await expect(login).toContainText('the JWT is kept off-chain');
  await expect(login).toContainText('a proving service receives the JWT');
  await expect(login).toContainText('validators check the proof and the ephemeral signature');
  await expect(login).not.toContainText('~2 seconds');
  await scan(page, 'deployment cards at 390px');
});

test('setup descriptions distinguish one simulated phase from reusable and circuit-specific parameters', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { Math.random = () => 0.25; });
  await page.goto('./');
  const ceremony = page.locator('#groth16-chain-status');
  await expect(ceremony).toContainText('This simulation shows one setup phase.');
  await expect(ceremony).toContainText('in each required phase');
  await page.getByRole('button', { name: 'Run ceremony simulation' }).press('Enter');
  await expect(ceremony).toContainText('5 of 5 participants');
  await expect(ceremony).toContainText('this simulated phase meets the one-honest-participant assumption');
  const plonk = page.locator('#exhibit-3');
  await expect(plonk).toContainText('Original PLONK can reuse verified universal parameters for circuits within the supported degree bound.');
  await expect(plonk).toContainText('The reusable parameters themselves still require a trusted setup.');
  await expect(page.locator('#exhibit-5')).toContainText('Soundness relies on the setup assumptions of that proof system');
  await expect(page.locator('#glossary')).toContainText('Secret values left over from a trusted setup.');
  await expect(page.locator('#glossary')).toContainText('The toy KZG opening uses one such value');
  await expect(page.locator('#glossary')).toContainText('Groth16 also uses circuit-specific parameters.');
  await expect(page.locator('#exhibit-1')).toContainText('other proof formats may grow slowly with the computation');
  await scan(page, 'setup phases and parameter scope at 390px');
});

test('rerunning the setup simulation withdraws the previous verdict while it runs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./#exhibit-5');
  await page.clock.install();
  const run = page.getByRole('button', { name: 'Run ceremony', exact: true });
  const result = page.locator('#ceremony-verdict');
  const calculation = page.locator('#ceremony-calc');

  await run.press('Enter');
  await page.clock.runFor(2100);
  await expect(calculation).toContainText('mod 17 = 7');
  await expect(result).toContainText('assumption satisfied');

  await run.press('Enter');
  await expect(calculation).toBeEmpty();
  await expect(result).toHaveText('Running the simulated setup phase…');
  await expect(run).toBeFocused();
  await expect(run).toBeDisabled();
  await page.keyboard.press('Enter');
  await page.clock.runFor(2100);
  await expect(calculation).toContainText('mod 17 = 7');
  await expect(run).toBeEnabled();
  await expect(run).toBeFocused();
  await scan(page, 'replayed setup simulation');
});

test('trusted setup verdicts keep simulated erasure and KZG binding distinct', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#exhibit-5');

  const takeaway = page.locator('#exhibit-5 .takeaway');
  await expect(takeaway).toContainText('each required phase');
  await expect(takeaway).toContainText('Learning τ can defeat the binding guarantee of a KZG commitment');
  await expect(takeaway).toContainText('The effect of a leak depends on the proof system and the affected parameters.');

  const verdict = page.locator('#ceremony-verdict');
  const controls = page.locator('#ceremony-toggles input[type="checkbox"]');
  await expect(verdict).toBeEmpty();
  await page.getByRole('button', { name: 'Run ceremony', exact: true }).press('Enter');
  await expect(verdict).toContainText('scenario inputs, not evidence');
  await expect(page.locator('#ceremony-calc')).toContainText(/mod 17 = 7/);
  await expect(page.locator('#ceremony-calc')).toContainText(/Public SRS element:.*34/);
  await controls.nth(2).uncheck();
  await expect(verdict).toBeEmpty();
  await page.getByRole('button', { name: 'Run ceremony', exact: true }).press('Enter');
  await expect(verdict).toContainText('No contributor is marked as erasing a secret.');
  await expect(verdict).toContainText('The scenario does not establish an actual disclosure.');
  await scan(page, 'ceremony assumption and stale evidence');
});
