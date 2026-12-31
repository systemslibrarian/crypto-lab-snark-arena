# crypto-lab-snark-arena

## BN254 security note

BN254’s 254-bit field does not provide 128-bit security. The draft summarizes an estimate of approximately 100 bits after exTNFS, based on earlier cryptanalysis—not a new break in November 2026. This is an estimated attack cost, not a measured key recovery. The live Groth16 proof still verifies its stated relation; successful verification does not certify the curve’s security. Proof sizes remain 128 bytes compressed and 256 bytes uncompressed. [CFRG Pairing-Friendly Curves, draft-16 §1.3](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-pairing-friendly-curves-16#section-1.3), dated 16 November 2026, is an active IRTF Internet-Draft, not a final standard. [See the note beside the live proof](https://systemslibrarian.github.io/crypto-lab-snark-arena/#bn254-security).

**Published context:** [Kim–Barbulescu, CRYPTO 2016, §§6–7](https://opencryptology.org/2015/1027.pdf) introduced exTNFS and called for revised pairing key sizes, including Barreto–Naehrig constructions. That paper does not give a BN254-specific numerical estimate. The later [Barbulescu–Duquesne paper, §6.2](https://link.springer.com/content/pdf/10.1007/s00145-018-9280-5.pdf) estimates **99.69 bits for its 256-bit BN example**, summarized as at most 100 bits. The CFRG draft above applies the approximately 100-bit historical estimate to BN254. These are older estimates of attack cost, not a present security guarantee or an explanation of the December advisory.

BLS12-381 is a common alternative in pairing-based systems, including [Ethereum's EIP-2537](https://eips.ethereum.org/EIPS/eip-2537). The shared notice below records what the December sources name.

### Curve status · Dec 2026

Reviewed **31 December 2026**. These entries record policy and advisory status. They do not disclose an attack.

#### OFFICIAL ACTION

- **U.S. joint statement · 30 December:** ODNI, ONCD, NSA, CISA and NIST list what to move to post-quantum cryptography first. **Mitigate immediately:** DSA, deprecated Diffie–Hellman groups (such as IKE groups 22, 23 and 24) and **pairing-based cryptography**. **Transition quickly:** prime-field elliptic curves other than **P-384 and P-521**, such as P-256 and Ed25519. The statement publishes no attack, cost, or security level, and does not mention RSA. [Joint statement](https://www.nist.gov/news-events/news/2026/12/usg-follow-joint-statement-post-quantum-cryptography)
- **NIST transition dates · 30 December:** These replace the dates in SP 800-131A and IR 8547. Elliptic curves smaller than 384 bits, including P-256 and Ed25519, are **deprecated now** and **disallowed after 2027**, except to verify signatures and recompute keys for information already protected. RSA, P-384 and P-521 are **deprecated after 2028**. NIST plans to disallow quantum-vulnerable public-key algorithms generally **after 2032**. The tables do not list X25519, secp256k1, pairings or hybrids by name. [NIST overview](https://csrc.nist.gov/projects/crypto-transitions) · [timelines](https://csrc.nist.gov/projects/crypto-transitions/timelines)
- **NSA · 2 December:** National Security Systems must accelerate their move to post-quantum cryptography. The advisory's inventory step flags elliptic curves other than **P-384 and P-521** for ECDH or ECDSA, and separately flags EdDSA and pairing-based cryptography. Those two exceptions apply to that inventory wording; they are not post-quantum protection. **RSA-3072 or P-384** are named as interim classical roots. [NSA press release][nsa] · [advisory, §§1–3][nsa-pdf]
- **Chrome · 3 December, clarified 11 December:** From **15 March 2027**, Chrome intends to reject chains to a **Chrome Root Store** root if **any CA key**, including an intermediate, uses **ECDSA P-256 (secp256r1)**. Affected sites will show a full-page certificate warning. Replacement chains must have no P-256 CA key; CNSA 1.0 compliance is preferred. **Leaf P-256 keys are encouraged to migrate but are not blocked by this rule. Locally trusted private PKIs are excluded.** Chrome recommends hybrid **X25519MLKEM768** and plans Merkle Tree Certificate support in early 2027. It identifies no specific finding behind this policy. [Chrome announcement][chrome] · [Root Program scope][chrome-scope]
- **Ethereum Foundation · 6 December:** “BN254 should now be treated as insecure, including against classical, non-quantum attackers.” The warning publishes no attack, cost, or security level. It states that Ethereum L1 and ordinary wallets are unaffected. [EF warning][ef]

#### REPORTED

The **New York Times** reported on 7 December that an unnamed source described a weakness in a weaker form of elliptic-curve cryptography. The curve was not named. Neither AI lab has confirmed that detail. [Original report][nyt] · [NYT reporting republished by the Inquirer, 8 December][nyt-copy]

#### NOT NAMED

**Anthropic and OpenAI's 5 December joint statement** says tests of unreleased models found weaknesses in some internet cryptography. It names no affected curve or algorithm. **secp256k1 and BLS12-381 are not named as affected curves in that statement or the EF warning.** The 30 December statement names neither, but its categories cover both: BLS12-381 is a pairing curve, and secp256k1 is a prime-field curve other than P-384 or P-521. “Not named” is not a security guarantee. [Joint statement][joint]

## What It Is

SNARK Arena runs genuine Groth16 proving and verification (Groth, EUROCRYPT 2016) and compares original PLONK (Gabizon et al., 2019) in conceptual panels. The setup visualizers use illustrative finite-field arithmetic. Both are succinct non-interactive arguments of knowledge: under their security assumptions, they prove knowledge of a witness satisfying a circuit without disclosing additional information beyond the public statement, in small proofs. That statement can itself reveal the witness. Computational soundness concerns false statements, for which no valid witness exists. Knowledge soundness adds an extraction requirement for a successful prover. The verifier does not perform that extraction. See [Groth (2016), §2.2](https://doi.org/10.1007/978-3-662-49896-5_11). Groth16 produces 128-byte proofs on BN254 with per-circuit trusted setup — that is the compressed encoding; the same three group elements occupy 256 bytes in a fixed-width uncompressed affine encoding. The browser API returns an object and the snarkjs CLI writes JSON. Groth16 verification also does work per public signal. The original PLONK comparison uses an illustrative size and a universal trusted setup reusable within its circuit-size bound. Both rely on pairing-based assumptions and are not post-quantum secure.

At the end of the page, a Python **Challenge** asks you to write the constraint-gap attack yourself: build an assignment that the weak XOR relation accepts and the repaired relation rejects, and measure how often your program wins. See [Challenge](#challenge-make-the-weak-xor-relation-claim-a-phantom-output) below.

## When to Use It

- ✅ Groth16: stable circuits where compact proofs and low verification cost matter, such as Zcash Sapling and Semaphore-style deployments.
- ✅ PLONK: circuits that evolve or where avoiding a new per-circuit ceremony is important, such as Aztec-style workflows and, until its 2026 wind-down, Polygon zkEVM.
- ✅ Halo2 (PLONK variant): when recursive proof composition or no trusted setup is needed — but "no trusted setup" is a property of the IPA backend that upstream (Zcash) halo2 uses, not of halo2 as such. The PSE fork swaps IPA for KZG for cheaper L1 verification, and KZG needs a ceremony.
- ❌ Groth16 and original KZG-based PLONK rely on pairing-based assumptions. Assess other PLONK-style variants by their commitment backend. Hash-based STARKs are a separate option when post-quantum resistance is required.
- ❌ A single-party setup requires trusting that one participant generated and destroyed the setup secrets correctly. A verified multi-party ceremony reduces that trust to at least one honest participant; these demo artifacts have no authenticated ceremony evidence.
- ✅ Use the interactive panels for teaching. They use `F₈₁₉₁` in the R1CS playground and `F₁₇` in the ceremony and KZG exhibits. The browser's separate Groth16 panel uses BN254 for its shipped proof artifacts. A production system needs a reviewed implementation and parameters chosen for its target security level.

## Live Demo

**[systemslibrarian.github.io/crypto-lab-snark-arena](https://systemslibrarian.github.io/crypto-lab-snark-arena/)**

Six numbered exhibits, a focused constraint-gap case study, a glossary, and a self-check quiz walk from what a zk-SNARK is — with an interactive R1CS circuit playground — through Groth16 and PLONK, a head-to-head comparison, the trusted-setup problem in depth (a small-field Powers of Tau simulation and a KZG teaching example), and production deployments. A featured panel generates and verifies a genuine Groth16 proof entirely in your browser with snarkjs: produce it, verify it (`true`), then change the public output and watch verification reject the existing proof (`false`). The result concerns that proof and output. Whether a witness exists for the changed statement is a separate question. The case study also generates an unmodified proof for a deliberately weak XOR relation, shows the explicit `(a,b,out)=(2,2,−4 mod r)` assignment that relation accepts, and runs the same assignment against a repaired circuit whose in-circuit bit constraints reject it. The featured Groth16 proof runs in the browser using shipped artifacts. The setup simulation illustrates the arithmetic and trust assumptions of a ceremony.

## What Can Go Wrong

- **Private input is not necessarily confidential.** The live proof panel publishes `out = x³ + x + 5`. All 21 slider values 0–20 have distinct outputs below field wraparound, so among slider values `out=35` identifies `x=3` without inspecting the proof. The slider is an input control. The circuit checks the equation over the BN254 scalar field and places no range constraint on `x`. For example, `out=5` corresponds to `x=0` in the slider, and also to the two field roots of `x²=-1` because the scalar modulus is 1 modulo 4. The toy playground likewise has only `x=3` in its 0–9 slider range, while its full field still has the documented three roots. This example teaches proof mechanics, not witness confidentiality; zero knowledge cannot undo information already implied by public inputs. This is separate from the unverified setup provenance described below.

- **Trusted-setup toxic waste** — soundness depends on protecting the setup secrets required by the specific construction. The small-field exhibit illustrates KZG opening verification. The browser's separate Groth16 example relies on its per-circuit setup material and its own assumptions.
- **Single-party setup** — trust rests entirely on that participant's honest generation and secret destruction. A multiparty setup distributes that trust. The one-honest-contributor assumption requires a verified update chain and an honest contribution whose secret was erased in each required phase. Participant counts and simulation controls provide no erasure evidence. The 17-element teaching group shows the arithmetic and displays the secret. Production requires groups where the discrete logarithm is assumed to be infeasible.
- **Not post-quantum** — the Groth16 and original KZG-based PLONK constructions covered here rest on pairing-based assumptions. A different PLONK-style backend can change the assumptions.
- **Under-constrained relations** — proof validity establishes only the relation actually encoded. The constraint-gap case study makes this concrete: a weak relation accepts a genuine, unmodified Groth16 proof for public inputs `(2,2)` and output `−4 mod r`, even though the intended Boolean-XOR computation rejects non-bits. The repair is `a(a−1)=0` and `b(b−1)=0` inside the circuit, followed by circuit-specific artifact regeneration; a browser input check is not a proof-relation repair.
- **Toy-field intuition** — the R1CS circuit playground uses `F₈₁₉₁` (2¹³ − 1), while the powers-of-tau ceremony and KZG-forgery exhibits use `F₁₇`. Both fields are small enough to verify by hand. Exhibits 02–04 compare fixed-width BN254 layouts. Groth16 uses eight coordinate words (256 bytes). The [snarkjs v0.7.5 PLONK Solidity exporter](https://github.com/iden3/snarkjs/blob/v0.7.5/src/plonk_exportsoliditycalldata.js) writes 18 coordinate words and six evaluations (768 proof bytes), with public inputs supplied separately. The displayed hex is illustrative. Those panels supply no performance measurements. Field size alone does not determine the security level of a pairing-friendly curve.

## Real-World Usage

- **Zcash** — Sapling uses Groth16 for Spend and Output proofs. Orchard uses Halo 2 for Action proofs. See the [Zcash protocol specification, §§5.4.10.2–5.4.10.3](https://zips.z.cash/protocol/protocol.pdf#page=112).
- **zkEVM rollups** — Aztec uses PLONK-family systems to prove correct execution off-chain, as did Polygon zkEVM (mainnet beta launched 27 March 2023; Polygon announced on 11 June 2025 that it would be deprecated in 2026, and its sequencer was sunset on 3 July 2026).
- **Anonymous membership** — [Semaphore](https://docs.semaphore.pse.dev/technical-reference/circuits) checks group membership and derives a scoped nullifier. The application checks for duplicate nullifiers. One identity per person depends on admission or credential checks. [World ID 4.0](https://worldcoin.github.io/world-id-protocol/world-id-4-specs/) distinguishes account uniqueness from the assurances of a credential.
- **zkLogin** — a Groth16 proof binds a valid provider-signed JWT to a Sui address and an ephemeral signing key. Validators check the proof and the ephemeral signature. The JWT is kept off-chain, and the documented proving service receives the JWT and per-user salt. See the [Sui zkLogin protocol overview](https://docs.sui.io/sui-stack/zklogin-integration#how-zklogin-works).
- **General zk-rollups** — succinct proofs let a chain check a batch without re-executing each transaction. Proof format and verification cost depend on the proving system and public inputs.

**Sources reviewed 15 November 2026:** Polygon zkEVM Mainnet Beta launched on 27 March 2023 ([Polygon blog](https://polygon.technology/blog/polygon-zkevm-mainnet-beta-is-live)). On 11 June 2025 Polygon announced it had "made the decision to deprecate Polygon zkEVM Mainnet Beta next year" ([Polygon forum](https://forum.polygon.technology/t/sunsetting-polygon-zkevm-mainnet-beta-in-2026/21020)), and Polygon's zkEVM page now states: "As of July 3, 2026, the Polygon zkEVM Mainnet Beta sequencer has been sunset" ([polygon.technology](https://polygon.technology/polygon-zkevm)). It is kept in this lab as a historical PLONK/FFLONK deployment.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-snark-arena
cd crypto-lab-snark-arena
npm install
npm run dev      # dev server
npm test         # Python kit tests, then the Vitest unit tests
npm run build && npm run test:a11y   # production build + WCAG a11y gate
```

## Build & Verify

| Command | What it checks |
| --- | --- |
| `npm test` | the Python kit's 16 tests (`python/tests`), then 70 Vitest cases in 8 files: 62 in `src/crypto/*.test.ts` and 8 for the Challenge game in `src/challenge/phantom-output.test.ts` |
| `npm run build` | the reading list, the type check, 9 maintenance tests (`tests/maintenance-controls.node.mjs`) and the production build |
| `npm run test:a11y` | 80 Playwright tests in 14 files against the production build, including the WCAG gate and the 13 Challenge tests in `e2e/challenge.spec.ts` |
| `npm run test:challenge-mutations` | 41 deliberate mistakes in the Challenge game (`scripts/challenge-mutations.mjs`); each must make its named unit test fail |
| `npm run test:mutations` | the focused mutation of the repaired XOR circuit; needs the circom compiler built by `scripts/verify-cubic-wasm.py` |

## Curve status sources

- [Curve status · Dec 2026 — shared dated notice and source links](https://github.com/systemslibrarian/crypto-lab/blob/main/docs/curve-status-2026-12.md).
- [Ethereum Foundation, BN254 security warning (6 December 2026)](https://blog.ethereum.org/2026/12/06/bn254-security-warning) — **OFFICIAL ACTION**; no attack, cost, or security level is published.
- [Kim–Barbulescu, Extended Tower Number Field Sieve (CRYPTO 2016), §§6–7](https://opencryptology.org/2015/1027.pdf) — the published reason pairing key sizes needed revision.
- [Barbulescu–Duquesne, Updating Key Size Estimations for Pairings, §6.2](https://link.springer.com/content/pdf/10.1007/s00145-018-9280-5.pdf) — the later historical estimate for a specified BN example.
- [CFRG Pairing-Friendly Curves, draft-16 §1.3](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-pairing-friendly-curves-16#section-1.3) — the draft's approximately 100-bit historical estimate for BN254; work in progress.
- [EIP-2537](https://eips.ethereum.org/EIPS/eip-2537) — BLS12-381 operations used in Ethereum.

## The Exhibits

1. **What a zk-SNARK is** — plus an **interactive R1CS circuit playground**: drag the private input `x` and watch the three constraints `(A·s)(B·s) = (C·s)` recompute over the toy field. The displayed witness vector contains the constant, private input, public output and intermediate wires. At `x = 3` the assignment `[1, 3, 35, 9, 27]` satisfies all three constraints. The wire control demonstrates how a changed wire can violate a multiplication constraint.
   - **★ Real proof (featured)** — generate and verify a Groth16 proof entirely in your browser with snarkjs. This circuit uses the same polynomial in the BN254 scalar field and publishes the output for the selected `x`. The toy playground checks assignments against the fixed output `35` over `F₈₁₉₁`. The live verifier accepts the original proof and rejects it when supplied with a changed public output.
   - **★ Constraint gap (paper-bounded case study)** — two real Circom/Groth16 relations separate intended witness computation from verifier constraints. The weak relation proves the explicit phantom output from Kolozyan et al.; the repaired relation rejects that same assignment while preserving all four legitimate XOR rows. Ordinary proof-byte tampering is shown separately.
2. **Groth16** with per-circuit trusted setup and a ceremony visualizer.
3. **PLONK** with a universal SRS and circuit flexibility. The prepared file examples are for snarkjs domain limits. The setup checks the compiled PLONK gate count rounded up to a power of two.
4. **Head-to-head** comparison on the same circuit, with a decision tree.
5. **The trusted-setup problem in depth** — a **small-field powers-of-tau model** showing the combined secret `τ = τ₁·τ₂·…·τₙ` as a running product (toggle who deletes their toxic waste), and a **toy KZG opening exercise** illustrating how disclosure of a setup value changes the assurance behind a verification result.
6. **Production deployments** in Zcash, WorldID/Semaphore, and zkLogin, with Polygon zkEVM kept as a historical case (wound down in 2026).
7. **Challenge** — write the constraint-gap attack yourself in Python and measure how often it works (see below).

## Challenge: make the weak XOR relation claim a phantom output

The last panel on the page runs your own Python in the browser (Pyodide). Kind: Build. Level: Advanced.

- **What your program receives.** `def build_input(oracle) -> dict:` gets an oracle with one free method, `oracle.info()`, at most 8 calls per game. It returns `{"a": ..., "out": ..., "r": ...}` as decimal text: a public input `a` that is not a bit (drawn fresh from the BN254 scalar field, never 0, 1 or (r + 1)/2), a claimed XOR output `out` (a fresh 0 or 1), and the field size `r`.
- **What it must return.** The whole public assignment `{"a": ..., "b": ..., "out": ...}`, three decimal texts of whole numbers from 0 to r − 1 (digits only, no sign, no leading zeros). Anything else stops the run as an error.
- **How a game is won.** The assignment keeps the game's `a` and `out`; the lab's `weakXorRelation` accepts it (out = a + b − 2ab mod r); `intendedXor` has no output for it, because a and b are not both bits; and the lab's `repairedXorRelation`, which also checks a(a − 1) = 0 and b(b − 1) = 0, rejects it. The game judges with these relation functions from `src/crypto/constraint-gap.ts`. It does not make a Groth16 proof in every game; the case study above it shows the real proofs.
- **Predicted results.** The worked solution solves the linear equation for b in the field, b = (out − a)(1 − 2a)⁻¹ mod r, and wins every game. The starter returns b = 0 and wins none, because a is never 0 or 1. The control, which divides as whole numbers instead of in the field, also gets b = 0 and wins none. A program that does not solve the equation wins a game with probability at most 1/r.
- **Python kit.** The page offers `snark-arena-python-kit.zip`, built from `python/`: the starter, the worked solution, `oracle.py` (a separate standard-library version of both relations and the game rules), `run_game.py`, a fixture computed with Python integers from the field order in EIP-197, and the kit's own tests. Run `python3 run_game.py starters/phantom_output.py` with Python 3.10 or newer. Run only your own or trusted Python files. The native kit runs them with your local account’s permissions, including access to files and the network available to that account.

## Real math, not mock-ups

The interactive panels run genuine finite-field arithmetic in the browser (`src/crypto/`): the R1CS witness check, modular inverse/exponentiation, polynomial division, the powers-of-tau SRS, KZG commit/open/verify, and the weak/repaired XOR relation over the BN254 scalar field. The R1CS playground uses the toy field `F₈₁₉₁`; the ceremony and KZG exhibits use `F₁₇` with a group of order 17 encoded mod 103, so every value is small enough to verify by hand. Real systems use the same constructions on 254-bit curves. The cryptographic core has no UI dependencies and is unit-tested in isolation: `npm run test:unit` runs 62 Vitest cases in `src/crypto/*.test.ts` — field KATs and homomorphism/Fermat properties, the powers-of-tau product and SRS encodings, KZG commit/open/verify round-trips, verify-rejects-a-lie, the leaked-`τ` forgery, R1CS witness checks, and independent XOR-domain/residue/public-signal checks.

**The verification inputs.** A KZG verifier checks `e(C·g⁻ʸ, g) = e(π, g^(τ−z))` using the commitment `C`, proof `π`, public claim `(z, y)`, and public setup points. The setup includes an encoded point for `τ`. The verifier has no access to the scalar `τ`. The browser calculates the related exponent equality `f(τ)−y = q(τ)(τ−z)` directly in its toy field. [Kate, Zaverucha and Goldberg §3.2, VerifyEval](https://cacr.uwaterloo.ca/techreports/2010/cacr2010-10.pdf).

The **Real proof** and **Constraint gap** panels go one step further and run the *production* stack — `snarkjs.groth16.fullProve` / `verify` on circom-compiled circuits and real trusted-setup proving keys — entirely client-side. For the gap lesson, the repository gate independently binds each shipped XOR proving key to its freshly rebuilt R1CS and shared phase-2 PTAU, exports and compares the verification key, and exercises the valid and phantom assignments. The Groth16/PLONK proof-size and timing figures in Exhibits 02–04 remain illustrative (labeled "simulated") and follow snarkjs benchmark conventions.

The Real proof panel times the complete `groth16.fullProve` call after snarkjs has loaded. The measured interval includes witness generation, proving and any WASM or proving-key reads during that call. It describes one browser run.

## Real SNARKs on GitHub Pages

A real SNARK needs no server: proving and verifying are pure client-side computation. The circuit artifacts are generated once and shipped as static files in `public/zk/` (witness-generator WASM, proving key, verification key, plus the XOR lesson's phase-2 PTAU), with snarkjs vendored in `public/vendor/`. The bundled snarkjs can use independent Web Workers on the served page. Shared-memory execution has separate cross-origin isolation requirements. Circuit artifacts and runtime costs grow with the circuit.

**On the trust in those artifacts.** The cubic recipe below documents a local two-phase snarkjs setup with one contribution in each phase and published entropy strings. Those strings alone do not establish public toxic waste: [snarkjs mixes fresh random bytes with the supplied entropy](https://github.com/iden3/snarkjs/blob/9a8f1c0083d18b9b5e18f526cfd729e7259423be/src/misc.js). The XOR regeneration helper likewise creates single-party teaching keys. The original setup execution records, contribution transcripts and secret destruction are not authenticated. The page performs genuine Groth16 proving and verification, but passing examples do not certify setup soundness. These are demo-only keys with **unverified ceremony provenance**, not production trust material. The featured panels and trust banners state the same limit.

All three witness generators have a separate [repeatable source-to-shipped-artifact check](docs/cubic-provenance.md): `python3 scripts/verify-cubic-wasm.py`. It builds authenticated pinned Circom source and compiles each captured circuit twice, requiring both results to match the shipped WASM. For the two XOR circuits it additionally verifies the shared PTAU, proves that each zkey is bound to the rebuilt R1CS/PTAU, compares the verification key exported from that zkey, and executes positive and negative proof controls. It does not certify toxic-waste destruction, reproduce the vendored snarkjs bundle from its source, or authenticate the original setup ceremony.

To regenerate the artifacts (requires the [circom](https://github.com/iden3/circom) compiler):

```bash
circom public/zk/cubic.circom --r1cs --wasm -p bn128 -o build
npx snarkjs powersoftau new bn128 8 pot.ptau
npx snarkjs powersoftau contribute pot.ptau pot1.ptau -e="random"
npx snarkjs powersoftau prepare phase2 pot1.ptau potf.ptau
npx snarkjs groth16 setup build/cubic.r1cs potf.ptau zk0.zkey
npx snarkjs zkey contribute zk0.zkey public/zk/cubic_final.zkey -e="random2"
npx snarkjs zkey export verificationkey public/zk/cubic_final.zkey public/zk/verification_key.json
# copy build/cubic_js/cubic.wasm -> public/zk/cubic.wasm

# Regenerate both XOR circuits plus a fresh demo-only setup using the exact
# vendored snarkjs bundle (this replaces the XOR WASM/PTAU/zkey/vkey files):
node scripts/build-xor-artifacts.mjs --circom /path/to/circom --out public/zk --circuit all
```

The constraint-gap example is a bounded adaptation of Kolozyan et al., [*Language-Agnostic Detection of Computation-Constraint Inconsistencies in ZKP Programs via Value Inference*](https://eprint.iacr.org/2025/2120), ePrint 2025/2120, revision 7 (11 April 2026), especially §§2.1–2.3 and §3.2.3. The paper's §3.2.3 XOR example supplies the computation/constraint mismatch and explicit `a=b=2` phantom output; this lab adapts it into two small public-input Circom/Groth16 relations. It does not implement CCC-Check, reproduce the §5 evaluation, or generalize beyond the concrete lesson; §7's limitations remain applicable.

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*

## Research review extension 31 October 2026

R20261031-09: A hypothetical semantic-outcome exercise distinguishes wrong-result acceptance, honest valid-execution rejection, ineffective mutations and malformed-proof rejection. It does not generate new proofs or reproduce Arguzz. The existing real weak-XOR and repaired-relation controls remain intact.

### Ceremony evidence exercise

The advanced ceremony panel checks final power-vector consistency, every retained update and its final endpoint, and inclusion of an exact retained contribution receipt. Cases cover a consistent replacement SRS, missing transcript, corrupted intermediate update and omitted contribution. It uses disclosed exponents in F_17, not pairings or proofs of knowledge, and cannot establish secrecy, receipt authenticity or erasure. A linear scan locates a bad toy link; no paper speedup or batching algorithm is implemented. [Baghery, Mertens and Sedaghat, ePrint 2023/1161](https://eprint.iacr.org/2023/1161), pp. 4–6 and §5, motivates the distinction; its updatable-SRS protocols are not transplanted into Groth16.

[nsa]: https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/
[nsa-pdf]: https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF
[nsa-copy]: https://omb.report/downloads/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-national-security-systems-national-security-agency-central-security-service-press-relea/pdf
[chrome]: https://blog.google/security/keeping-https-connections-safe-in-chrome/
[chrome-scope]: https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o
[ef]: https://blog.ethereum.org/2026/12/06/bn254-security-warning
[nyt]: https://www.nytimes.com/2026/12/07/us/politics/nsa-encryption-ai.html
[nyt-copy]: https://www.inquirer.com/news/nation-world/ai-national-security-break-encryption-elliptic-curve-cryptography-anthropic-openai-china-20261208.html
[joint]: https://www.anthropic.com/news/joint-statement-cryptography

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Groth16 construction.** Jens Groth. On the Size of Pairing-Based Non-interactive Arguments. Advances in Cryptology – EUROCRYPT 2016, 2016, pp. 305-326. [doi:10.1007/978-3-662-49896-5_11](https://doi.org/10.1007/978-3-662-49896-5_11). The original publication defining the pairing-based proof construction.
- **Computation-constraint mismatches in ZKP programs.** Arman Kolozyan, Bram Vandenbogaerde, Janwillem Swalens, Lode Hoste, Stefanos Chaliasos, Coen De Roover. Language-Agnostic Detection of Computation-Constraint Inconsistencies in ZKP Programs via Value Inference. 2026 IEEE Symposium on Security and Privacy (SP), 2026, pp. 3091-3110. [doi:10.1109/sp63933.2026.00207](https://doi.org/10.1109/sp63933.2026.00207). Models how the computation that produces a witness and the constraints the verifier checks can disagree, sorts the resulting vulnerabilities into a taxonomy and reports 15 previously unknown ones in six ZKP projects; the constraint-gap case study and the Challenge adapt this paper's XOR example and its phantom output.
- **Underconstrained circuits.** Shankara Pailoor, Yanju Chen, Franklyn Wang, Clara Rodríguez-Núñez, Jacob Van Geffen, Jason Morton, Michael A. Chu, Brian Gu, Yu Feng, Işıl Dillig. Automated Detection of Under-Constrained Circuits in Zero-Knowledge Proofs. Proceedings of the ACM on Programming Languages 7 (PLDI), 2023, pp. 1510-1532. [doi:10.1145/3591282](https://doi.org/10.1145/3591282). Explains how a circuit compiled from a ZKP language such as Circom can be underconstrained, admitting more than one witness for the same input so that a malicious prover gets a proof accepted that should be rejected, and finds such circuits automatically with SMT solving (QED²): the wider class of bug behind the lab's warning on under-constrained relations.
- **Original KZG commitment paper.** Aniket Kate, Gregory M. Zaverucha, Ian Goldberg. Constant-Size Commitments to Polynomials and Their Applications. Advances in Cryptology – ASIACRYPT 2010, 2010, pp. 177-194. [doi:10.1007/978-3-642-17373-8_11](https://doi.org/10.1007/978-3-642-17373-8_11). Defines the constant-size polynomial commitment that PLONK builds on; the toy KZG opening in the Trusted setup exhibit follows its verification check, and that exhibit's forgery shows what a disclosed setup value τ does to that check.
- **Multi-party setup with one honest party.** Eli Ben-Sasson, Alessandro Chiesa, Matthew Green, Eran Tromer, Madars Virza. Secure Sampling of Public Parameters for Succinct Zero Knowledge Proofs. 2015 IEEE Symposium on Security and Privacy, 2015, pp. 287-304. [doi:10.1109/sp.2015.25](https://doi.org/10.1109/sp.2015.25). Explains why leaked setup randomness lets a malicious party make convincing proofs of false statements, and generates zk-SNARK parameters with a multi-party protocol that stays secure if at least one party is honest: the trust model of the powers-of-tau ceremony in the Trusted setup exhibit.
- **Extended tower number field sieve.** Taechan Kim, Razvan Barbulescu. Extended Tower Number Field Sieve: A New Complexity for the Medium Prime Case. Advances in Cryptology – CRYPTO 2016, 2016, pp. 543-571. [doi:10.1007/978-3-662-53018-4_20](https://doi.org/10.1007/978-3-662-53018-4_20). Extends the tower number field sieve to a faster discrete-logarithm algorithm in finite fields of medium prime characteristic (exTNFS); its §§6–7 call for revised pairing key sizes, including for Barreto–Naehrig curves, the published reason behind the lab's BN254 security note.
- **Updated pairing key sizes.** Razvan Barbulescu, Sylvain Duquesne. Updating Key Size Estimations for Pairings. Journal of Cryptology 32(4), 2019, pp. 1298-1336. [doi:10.1007/s00145-018-9280-5](https://doi.org/10.1007/s00145-018-9280-5). Updates key-size estimates for pairing-based cryptography; its §6.2 puts its 256-bit BN example at 99.69 bits, the historical figure behind the approximately 100-bit estimate in the lab's BN254 security note.

<!-- END GENERATED FURTHER READING -->

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [STARK Tower](https://systemslibrarian.github.io/crypto-lab-stark-tower/)
- [ZK Arena](https://systemslibrarian.github.io/crypto-lab-zk-arena/)
- [Bulletproofs](https://systemslibrarian.github.io/crypto-lab-bulletproofs/)
- [ZK Proof Lab](https://systemslibrarian.github.io/crypto-lab-zk-proof-lab/)
- [MPCitH Sign](https://systemslibrarian.github.io/crypto-lab-mpcith-sign/)

<!-- END GENERATED RELATED DEMOS -->

The page and these two lists share `src/reading.json` and `src/related.json`. Run `npm run reading:write` in the application directory after editing either; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.
