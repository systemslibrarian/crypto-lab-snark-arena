// Real, in-browser Groth16 proving and verification via snarkjs. This is NOT
// simulated: it generates a genuine BN254 proof for the same polynomial as the
// playground. Its public output is computed from x. The artifacts come from a
// local setup with unverified original ceremony provenance. Every file is static, served
// from /zk/ — which is exactly why this works on GitHub Pages with no backend.

import { artifactUrl, fetchVerificationKey, loadSnarkjs } from './snarkjs';

const WASM = artifactUrl('cubic.wasm');
const ZKEY = artifactUrl('cubic_final.zkey');
const VKEY_URL = artifactUrl('verification_key.json');

// Groth16 on BN254: A (G1, 2×32B) + B (G2, 4×32B) + C (G1, 2×32B) = 256 bytes
// uncompressed; 128 bytes compressed. Constant regardless of circuit size.
//
// The panel used to print the 256 literal beside a genuinely measured proving
// time, which reads as a measurement of the object on screen. Count the field
// elements in the proof snarkjs actually returned instead: snarkjs appends a
// projective coordinate to each point. Count only the coordinates used by
// the fixed-width affine encoding. The API object and JSON have other sizes.
const FIELD_ELEMENT_BYTES = 32; // one BN254 base-field coordinate

function uncompressedProofBytes(proof: { pi_a: unknown[]; pi_b: unknown[][]; pi_c: unknown[] }): number {
  // G1 points are [x, y, z]; G2 points are [[x0,x1],[y0,y1],[z0,z1]]. Drop the
  // trailing projective coordinate and count the remaining base-field entries.
  const g1 = (pt: unknown[]) => pt.length - 1;
  const g2 = (pt: unknown[][]) => (pt.length - 1) * pt[0].length;
  const coords = g1(proof.pi_a) + g2(proof.pi_b) + g1(proof.pi_c);
  return coords * FIELD_ELEMENT_BYTES;
}

interface ProofState { proof: any; publicSignals: string[]; }

let vkey: any = null;
let last: ProofState | null = null;
function setBusy(host: HTMLElement, msg: string): void {
  host.className = 'calc-box';
  host.innerHTML = `<div class="calc-line">${msg}<span class="rp-spinner" aria-hidden="true"></span></div>`;
}

function trunc(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(trunc).join(', ')}]`;
  const s = String(v);
  return s.length > 18 ? `${s.slice(0, 10)}…${s.slice(-6)}` : s;
}

function fmtPt(coords: unknown[]): string {
  // Truncated big-integer coordinates of a curve point (G1 flat, G2 nested).
  return `<div class="rp-pt">${coords.map((c) => trunc(c)).join('<br>')}</div>`;
}

export function initRealProof(): void {
  const panel = document.getElementById('realproof');
  if (!panel) return;

  const xInput = document.getElementById('rp-x') as HTMLInputElement | null;
  const xVal = document.getElementById('rp-x-val');
  const proveBtn = document.getElementById('rp-prove') as HTMLButtonElement | null;
  const verifyBtn = document.getElementById('rp-verify') as HTMLButtonElement | null;
  const tamperBtn = document.getElementById('rp-tamper') as HTMLButtonElement | null;
  const out = document.getElementById('rp-out');
  if (!xInput || !proveBtn || !verifyBtn || !tamperBtn || !out) return;

  let evidenceVersion = 0;
  const lockVerify = (disabled: boolean) => {
    verifyBtn.removeAttribute('aria-disabled');
    tamperBtn.removeAttribute('aria-disabled');
    verifyBtn.disabled = disabled;
    tamperBtn.disabled = disabled;
  };
  const syncX = () => { if (xVal) xVal.textContent = xInput.value; };
  const changedInputMessage = (waiting: boolean) => {
    out.className = 'calc-box';
    const line = document.createElement('div');
    line.className = 'calc-line';
    line.textContent = waiting
      ? 'Input changed. Waiting for the previous proof request to finish.'
      : 'Input changed. Generate a new proof for the current witness.';
    out.replaceChildren(line);
  };
  const retireProof = () => {
    evidenceVersion += 1;
    last = null;
    lockVerify(true);
    changedInputMessage(proveBtn.getAttribute('aria-busy') === 'true');
  };
  xInput.addEventListener('input', () => {
    syncX();
    retireProof();
  });
  syncX();
  last = null;
  lockVerify(true);

  proveBtn.addEventListener('click', async () => {
    if (proveBtn.getAttribute('aria-busy') === 'true') return;
    const x = Number(xInput.value);
    const requestVersion = ++evidenceVersion;
    last = null;
    proveBtn.setAttribute('aria-busy', 'true');
    proveBtn.setAttribute('aria-disabled', 'true');
    lockVerify(true);
    setBusy(out, `Loading snarkjs and generating a real Groth16 proof for x = ${x}… `);
    try {
      const snarkjs = await loadSnarkjs();
      const t0 = performance.now();
      const { proof, publicSignals } = await snarkjs.groth16.fullProve({ x }, WASM, ZKEY);
      const ms = (performance.now() - t0).toFixed(0);
      if (requestVersion !== evidenceVersion) return;
      if (!Array.isArray(proof?.pi_a) || !Array.isArray(proof?.pi_b) || !Array.isArray(proof?.pi_c)) {
        throw new Error('unexpected proof shape');
      }
      last = { proof, publicSignals };
      const proofBytes = uncompressedProofBytes(proof);
      out.className = 'calc-box';
      out.innerHTML = `
        <div class="calc-line"><strong>Proof generated in ${ms} ms</strong> — a Groth16 proof on BN254. Verification pending.</div>
        <div class="calc-line">The timer starts after snarkjs loads and covers witness generation, proving and any artifact loads during that call. It reports the elapsed time for this browser run.</div>
        <div class="calc-line">Public output supplied for verification: <strong>out = ${publicSignals[0]}</strong> &nbsp;<span class="muted">(this public output identifies x in the slider range 0–20)</span></div>
        <div class="calc-line">x is a private circuit input, not an additional public signal. This example shows proof mechanics; it does not keep that small witness confidential.</div>
        <div class="calc-line">Proof size: <strong>${proofBytes} bytes</strong> &mdash; counted from the proof object shown below (${proofBytes / FIELD_ELEMENT_BYTES} BN254 base-field coordinates &times; ${FIELD_ELEMENT_BYTES} B, uncompressed affine encoding). This is the binary coordinate size, not the JSON length.</div>
        <div class="calc-line">The third coordinate shown for each point is a projective coordinate used by the API. The affine size counts the first two coordinates only, with two base-field elements per G2 coordinate.</div>
        <div class="rp-proof"><div class="muted">proof.A (G1):</div>${fmtPt(proof.pi_a)}<div class="muted">proof.B (G2):</div>${fmtPt(proof.pi_b)}<div class="muted">proof.C (G1):</div>${fmtPt(proof.pi_c)}</div>
        <div class="calc-line">Now verify it against the verification key — or tamper with the public output and watch it fail.</div>`;
      lockVerify(false);
    } catch (err) {
      if (requestVersion !== evidenceVersion) return;
      out.className = 'calc-box cb-bad';
      const message = document.createElement('div');
      message.className = 'calc-line';
      message.textContent = `Proving failed: ${String(err)}. To recover from a connection problem, try Generate Proof again when the files are available.`;
      out.replaceChildren(message);
    } finally {
      proveBtn.removeAttribute('aria-busy');
      proveBtn.removeAttribute('aria-disabled');
      if (requestVersion !== evidenceVersion) changedInputMessage(false);
    }
  });

  async function getVkey(): Promise<any> {
    // Revalidate the HTTP response until an ordinary proof verifies with this key.
    return vkey ?? fetchVerificationKey(VKEY_URL, 'no-cache');
  }

  verifyBtn.addEventListener('click', async () => {
    if (!last || verifyBtn.disabled || verifyBtn.getAttribute('aria-disabled') === 'true') return;
    const snap = last;
    const requestVersion = evidenceVersion;
    // Keep keyboard focus visible while blocking duplicate activations.
    verifyBtn.setAttribute('aria-disabled', 'true');
    tamperBtn.disabled = true;
    setBusy(out, 'Verifying the proof against the verification key… ');
    try {
      const snarkjs = await loadSnarkjs();
      const vk = await getVkey();
      const ok = await snarkjs.groth16.verify(vk, snap.publicSignals, snap.proof);
      if (requestVersion !== evidenceVersion) return;
      vkey = ok ? vk : null;
      out.className = `calc-box ${ok ? 'cb-ok' : 'cb-bad'}`;
      const explanation = ok
        ? `The verifier checked the pairing equation using only the public output (${snap.publicSignals[0]}), the proof, and the verification key. It never saw x as an input, but the public output still identifies x over the slider range 0–20. Zero knowledge hides no information already implied by that statement.`
        : 'The verification library rejected this proof and public input. This result does not identify which check failed. The proof is still available if you want to retry Verify.';
      out.innerHTML = `<div class="calc-verdict ${ok ? 'pv-ok' : 'pv-bad'}">${ok ? '✓' : '✗'} groth16.verify → ${ok}</div>
        <div class="calc-line">${explanation}</div>`;
    } catch (err) {
      if (requestVersion !== evidenceVersion) return;
      vkey = null;
      out.className = 'calc-box cb-bad';
      const message = document.createElement('div');
      message.className = 'calc-line';
      message.textContent = `Verification error: ${String(err)}. The proof is still available. Retry Verify when the verification key is available.`;
      out.replaceChildren(message);
    } finally {
      if (requestVersion === evidenceVersion && last === snap) lockVerify(false);
    }
  });

  tamperBtn.addEventListener('click', async () => {
    if (!last || tamperBtn.disabled || tamperBtn.getAttribute('aria-disabled') === 'true') return;
    const snap = last; // pin the proof in case a new Prove resolves mid-await
    const requestVersion = evidenceVersion;
    verifyBtn.disabled = true;
    tamperBtn.setAttribute('aria-disabled', 'true');
    const realOut = snap.publicSignals[0];
    const faked = String(BigInt(realOut) + 1n); // Change the claim supplied with this proof.
    setBusy(out, `Checking this proof against a changed public output (${faked} instead of ${realOut})… `);
    try {
      const snarkjs = await loadSnarkjs();
      const vk = await getVkey();
      const ok = await snarkjs.groth16.verify(vk, [faked], snap.proof);
      if (requestVersion !== evidenceVersion) return;
      out.className = 'calc-box cb-bad';
      const outcome = ok
        ? 'The verifier unexpectedly accepted the changed public output. Treat this check as failed.'
        : 'The Groth16 pairing check rejects the proof for this changed output. Whether a witness exists for that output is a separate question. That rejection gives no evidence of secret destruction or trustworthy setup for these demo keys, whose setup provenance remains unverified.';
      out.innerHTML = `<div class="calc-verdict pv-bad">✗ groth16.verify → ${ok}</div>
        <div class="calc-line">We submitted the original proof with a changed public output (${faked} ≠ ${realOut}). ${outcome}</div>`;
    } catch (err) {
      if (requestVersion !== evidenceVersion) return;
      out.className = 'calc-box cb-bad';
      out.innerHTML = `<div class="calc-line">Verification error: ${String(err)}</div>`;
    } finally {
      if (requestVersion === evidenceVersion && last === snap) lockVerify(false);
    }
  });
}
