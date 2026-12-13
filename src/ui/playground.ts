// Interactive R1CS circuit playground. Renders the live witness vector and the
// three constraint checks for x^3 + x + 5 = 35 as the user drags the secret x.

import {
  evaluateWitness, satisfyingWitnesses, WIRES, PUBLIC_OUT, R1CS_PRIME, type WitnessReport,
} from '../crypto/r1cs';

const FORGED_V2 = 99; // an obviously-wrong intermediate wire for the cheat demo

// Enumerated once from the field itself, never hardcoded. Over F_8191 the cubic
// has more than the one integer root, and the slider's 0..9 range hides that.
const ROOTS = satisfyingWitnesses();

function rootsSentence(): string {
  const inRange = ROOTS.filter((r) => r <= 9);
  const list = ROOTS.join(', ');
  if (ROOTS.length === 1) {
    return `Exactly one field element satisfies the circuit: x = ${list}.`;
  }
  return `${ROOTS.length} field elements satisfy the circuit over F<sub>${R1CS_PRIME}</sub>: `
    + `<strong>${list}</strong>. The slider only reaches 9, so ${inRange.join(' and ')} `
    + `${inRange.length === 1 ? 'is the only one' : 'are the only ones'} you can dial in — `
    + 'but "only x = 3" is a statement about the integers, not about this field.';
}

function renderWitness(host: HTMLElement, report: WitnessReport, cheating: boolean): void {
  const cells = report.witness
    .map((val, i) => {
      const name = WIRES[i];
      const forged = cheating && name === 'v2';
      const pub = name === 'out';
      const cls = forged ? 'wv-cell wv-forged' : pub ? 'wv-cell wv-public' : 'wv-cell';
      const tag = pub ? '<span class="wv-tag">public</span>' : name === '1' ? '<span class="wv-tag">const</span>' : '<span class="wv-tag">private</span>';
      return `<div class="${cls}"><span class="wv-name">${name}</span><span class="wv-val">${val}</span>${tag}</div>`;
    })
    .join('');
  host.innerHTML = `<div class="wv-label">Witness vector s (mod ${R1CS_PRIME}):</div><div class="wv-row">${cells}</div>`;
}

function renderConstraints(host: HTMLElement, report: WitnessReport): void {
  host.innerHTML = report.results
    .map((r) => {
      const ok = r.holds;
      const mark = ok ? '✓' : '✗';
      const product = (r.as * r.bs) % R1CS_PRIME;
      // Left side is the real product (A·s)(B·s); right side is the claimed C·s.
      const eval_ = ok ? `${r.as} · ${r.bs} = ${r.cs}` : `${r.as} · ${r.bs} = ${product} ≠ ${r.cs}`;
      return `<div class="cn-row ${ok ? 'cn-ok' : 'cn-bad'}" role="listitem">
        <span class="cn-mark" aria-hidden="true">${mark}</span>
        <span class="cn-label">${r.constraint.label}</span>
        <span class="cn-human">${r.constraint.human}</span>
        <span class="cn-eval">${eval_}</span>
      </div>`;
    })
    .join('');
}

function renderVerdict(host: HTMLElement, report: WitnessReport, cheating: boolean): void {
  if (report.satisfied) {
    host.className = 'play-verdict pv-ok';
    host.innerHTML = `<strong>✓ Valid witness.</strong> Every constraint holds and the output wire equals the public statement (${PUBLIC_OUT}). Over this slider's 0–9 range, the public statement already identifies x = ${report.x}. A SNARK can prove knowledge without additional witness disclosure, but cannot hide that public inference. ${rootsSentence()}`;
    return;
  }
  host.className = 'play-verdict pv-bad';
  if (cheating) {
    const failedLabels = report.results.filter((r) => !r.holds).map((r) => r.constraint.label).join(' and ');
    host.innerHTML = `<strong>✗ Assignment rejected.</strong> Setting v2 = ${FORGED_V2} breaks <strong>${failedLabels}</strong>. This playground checks the displayed equations directly. A separate proof verifier checks the relation encoded in its circuit.`;
    return;
  }
  const failed = report.results.find((r) => !r.holds)!;
  host.innerHTML = `<strong>✗ Not a satisfying witness.</strong> The multiplication wires are consistent, but x = ${report.x} gives x³ + x + 5 = ${report.computedOut}, so constraint <strong>${failed.constraint.label}</strong> can't equal the public output ${PUBLIC_OUT}. ${rootsSentence()}`;
}

export function initPlayground(): void {
  const slider = document.getElementById('play-x') as HTMLInputElement | null;
  const xVal = document.getElementById('play-x-val');
  const witnessHost = document.getElementById('play-witness');
  const constraintHost = document.getElementById('play-constraints');
  const verdictHost = document.getElementById('play-verdict');
  const cheatBtn = document.getElementById('play-cheat') as HTMLButtonElement | null;
  const resetBtn = document.getElementById('play-reset') as HTMLButtonElement | null;
  const cheatNote = document.getElementById('play-cheat-note');
  if (!slider || !witnessHost || !constraintHost || !verdictHost) return;

  // The section takeaway used to assert "Only x = 3 satisfies all three" as a
  // fixed string. Fill it from the enumerated root set instead.
  const rootsHost = document.getElementById('play-roots');
  if (rootsHost) rootsHost.innerHTML = rootsSentence();

  let cheating = false;

  function update(): void {
    const x = Number(slider!.value);
    if (xVal) xVal.textContent = String(x);
    const report = evaluateWitness(x, cheating ? FORGED_V2 : undefined);
    renderWitness(witnessHost!, report, cheating);
    renderConstraints(constraintHost!, report);
    renderVerdict(verdictHost!, report, cheating);
  }

  slider.addEventListener('input', () => {
    if (cheating) {
      // Leaving cheat mode when the user starts exploring honestly again.
      cheating = false;
      toggleCheatUI();
    }
    update();
  });

  function toggleCheatUI(): void {
    if (cheatBtn) cheatBtn.hidden = cheating;
    if (resetBtn) resetBtn.hidden = !cheating;
    if (cheatNote) {
      cheatNote.textContent = cheating
        ? 'The v2 wire now differs from the computed value. Compare the failed equations above.'
        : '';
    }
  }

  cheatBtn?.addEventListener('click', () => {
    const hadFocus = document.activeElement === cheatBtn;
    cheating = true;
    toggleCheatUI();
    update();
    if (hadFocus) resetBtn?.focus();
  });
  resetBtn?.addEventListener('click', () => {
    const hadFocus = document.activeElement === resetBtn;
    cheating = false;
    toggleCheatUI();
    update();
    if (hadFocus) cheatBtn?.focus();
  });

  update();
}
