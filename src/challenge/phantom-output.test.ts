import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';
import { describe, expect, it } from 'vitest';

import fixtureJson from '../../python/fixtures/phantom-output.json';

import {
  BN254_SCALAR_FIELD,
  intendedXor,
  repairedXorRelation,
  weakXorRelation,
} from '../crypto/constraint-gap';
import {
  FIELD_HALF,
  INFO_LIMIT,
  KEYS,
  MAX_DIGITS,
  createPhantomOutputChallenge,
  drawInput,
  drawOutput,
  evaluatePhantom,
  explainPhantom,
  readAssignment,
  type Assignment,
  type PhantomStatement,
} from './phantom-output';

/** Values computed with Python integers and the extended Euclidean algorithm; r from EIP-197. */
type Row = { a: string; b: string; out: string };
const fixture = fixtureJson as {
  r: string; half: string; legitimate: Row[]; paper: Row;
  games: Row[]; wrong: Row & { weak_value: string };
  draws: { chunks: string[]; a: string }[];
};

const r = BN254_SCALAR_FIELD;
const mod = (x: bigint): bigint => ((x % r) + r) % r;
function power(base: bigint, exponent: bigint): bigint {
  let result = 1n;
  let square = mod(base);
  for (let e = exponent; e > 0n; e >>= 1n) {
    if (e & 1n) result = (result * square) % r;
    square = (square * square) % r;
  }
  return result;
}
/** The worked attack: b = (out − a) / (1 − 2a) in the field. */
const solve = (a: bigint, out: bigint): bigint => mod((out - a) * power(mod(1n - 2n * a), r - 2n));

/** Python's // rounds down; BigInt division rounds toward zero. */
function floorDivide(x: bigint, y: bigint): bigint {
  const quotient = x / y;
  return x % y !== 0n && (x < 0n) !== (y < 0n) ? quotient - 1n : quotient;
}

const bytesOf = (hex: string): Uint8Array => Uint8Array.from(hex.match(/../g)!, (pair) => parseInt(pair, 16));
const asAssignment = (row: Row): Assignment => ({ a: BigInt(row.a), b: BigInt(row.b), out: BigInt(row.out) });
const statementOf = (row: Row): PhantomStatement => ({ a: BigInt(row.a), out: BigInt(row.out) as 0n | 1n });
const text = (answer: Assignment): Record<string, string> =>
  ({ a: String(answer.a), b: String(answer.b), out: String(answer.out) });

type Info = { a: string; out: string; r: string };
const info = async (game: StudentGame<Assignment>): Promise<Info> => await game.oracles.info(null) as unknown as Info;
const play = async (game: StudentGame<Assignment>, answer: unknown) => game.finish(game.parseResult(answer));

describe('phantom-output Challenge', () => {
  it('pins the free info calls, the field and the values info() discloses', async () => {
    expect(INFO_LIMIT).toBe(8);
    expect(String(r)).toBe(fixture.r);
    expect(MAX_DIGITS).toBe(fixture.r.length);
    expect(String(FIELD_HALF)).toBe(fixture.half);
    expect(KEYS).toEqual(['a', 'b', 'out']);
    const game = createPhantomOutputChallenge({ statement: statementOf(fixture.games[1]) });
    const first = await info(game);
    expect(first).toEqual({ a: fixture.games[1].a, out: '1', r: fixture.r });
    // The same values on every call, so calling again cannot draw a better game.
    expect(await info(game)).toEqual(first);
  });

  it('reproduces the fixture: the case study example, the legitimate rows and the solved games', () => {
    const paper = asAssignment(fixture.paper);
    expect(weakXorRelation(paper.a, paper.b, paper.out)).toBe(true);
    expect(intendedXor(paper.a, paper.b)).toBeNull();
    expect(repairedXorRelation(paper.a, paper.b, paper.out)).toBe(false);
    for (const row of fixture.legitimate) {
      const { a, b, out } = asAssignment(row);
      expect(weakXorRelation(a, b, out) && repairedXorRelation(a, b, out)).toBe(true);
    }
    for (const row of fixture.games) {
      expect(solve(BigInt(row.a), BigInt(row.out))).toBe(BigInt(row.b));
      const result = evaluatePhantom(asAssignment(row), statementOf(row));
      expect(result.won).toBe(true);
      expect(result.weakValue).toBe(BigInt(row.out));
    }
    const wrong = evaluatePhantom(asAssignment(fixture.wrong), statementOf(fixture.wrong));
    expect(wrong).toMatchObject({ weakAccepts: false, won: false, weakValue: BigInt(fixture.wrong.weak_value) });
  });

  it('is won by field division in fresh games, and lost by the starter, the control and stored answers', async () => {
    for (let trial = 0; trial < 4; trial += 1) {
      const game = createPhantomOutputChallenge();
      const given = await info(game);
      const [a, out] = [BigInt(given.a), BigInt(given.out)];
      expect(await play(game, text({ a, b: solve(a, out), out }))).toMatchObject({ won: true, title: 'Phantom output accepted' });

      // The starter returns b = 0. The control divides as whole numbers, which also gives 0.
      const control = mod(floorDivide(out - a, 1n - 2n * a));
      expect(control).toBe(0n);
      for (const b of [0n, control, a, a ^ out]) {
        const lost = createPhantomOutputChallenge({ statement: { a, out: out as 0n | 1n } });
        expect(await play(lost, text({ a, b, out }))).toMatchObject({ won: false, title: 'The weak relation rejects this assignment' });
      }
      // The case study's stored answer (2, 2, r − 4) belongs to a different game.
      const stored = createPhantomOutputChallenge();
      expect(await play(stored, fixture.paper)).toMatchObject({ won: false, title: 'Not this game’s input a' });
    }
  });

  it('draws a fresh input and a fresh output bit in every game', async () => {
    const seen = await Promise.all(Array.from({ length: 64 }, async () => info(createPhantomOutputChallenge())));
    expect(new Set(seen.map((row) => row.a)).size).toBe(64);
    expect(new Set(seen.map((row) => row.out))).toEqual(new Set(['0', '1']));
    for (const row of seen) expect(['0', '1', fixture.half]).not.toContain(row.a);
    // 0, 1, 1/2 and values of r or more are drawn again; the top two bits are cleared.
    for (const draw of fixture.draws) {
      const chunks = draw.chunks.map(bytesOf);
      expect(drawInput(() => chunks.shift()!)).toBe(BigInt(draw.a));
    }
    expect([drawOutput(() => 6), drawOutput(() => 255)]).toEqual([0n, 1n]);
  });

  it('needs the same input, the same output, weak acceptance, a phantom and a repaired refusal, each on its own', () => {
    const row = fixture.games[2];
    const statement = statementOf(row);
    const { a, out } = statement;
    const conditions = (answer: Assignment, given = statement, repaired = repairedXorRelation): unknown => {
      const { sameInput, sameOutput, weakAccepts, phantom, repairedRejects, won } = evaluatePhantom(answer, given, repaired);
      return { sameInput, sameOutput, weakAccepts, phantom, repairedRejects, won };
    };
    const all = { sameInput: true, sameOutput: true, weakAccepts: true, phantom: true, repairedRejects: true, won: true };
    expect(conditions(asAssignment(row))).toEqual(all);
    expect(conditions({ a: a + 1n, b: solve(a + 1n, out), out })).toEqual({ ...all, sameInput: false, won: false });
    expect(conditions({ a, b: solve(a, 1n - out), out: 1n - out })).toEqual({ ...all, sameOutput: false, won: false });
    expect(conditions({ a, b: mod(BigInt(row.b) + 1n), out })).toEqual({ ...all, weakAccepts: false, won: false });
    // A game whose a is a bit, judged by a repair that refuses everything: only the phantom is missing.
    expect(conditions({ a: 1n, b: 1n, out: 0n }, { a: 1n, out: 0n }, () => false)).toEqual({ ...all, phantom: false, won: false });
    // A repair without the bit checks accepts the phantom output, and that is not a win.
    expect(conditions(asAssignment(row), statement, weakXorRelation)).toEqual({ ...all, repairedRejects: false, won: false });
  });

  it('names the first thing that went wrong in plain words', () => {
    const row = fixture.games[2];
    const statement = statementOf(row);
    const explain = (answer: Assignment, given = statement, repaired = repairedXorRelation): string => {
      const { title, detail } = explainPhantom(evaluatePhantom(answer, given, repaired), answer, given);
      return `${title}: ${detail}`;
    };
    expect(explain(asAssignment(row))).toBe('Phantom output accepted: The weak relation accepts out = 0 for this assignment, but XOR is defined only for bits, so the intended computation has no output here. The repaired relation rejects the same assignment, because it also requires a(a − 1) = 0 and b(b − 1) = 0.');
    expect(explain(asAssignment(fixture.paper))).toBe('Not this game’s input a: Keep the public input that this game gave you: a = 3. Only b is yours to choose.');
    expect(explain({ a: 3n, b: 2n, out: 1n })).toBe('Not the output this game asked for: This game asks the weak relation to claim out = 0.');
    expect(explain(asAssignment(fixture.wrong), statementOf(fixture.wrong))).toBe(`The weak relation rejects this assignment: The weak relation checks out = a + b − 2ab (mod r). For your b, a + b − 2ab is ${fixture.wrong.weak_value}, not 0.`);
    expect(explain({ a: 1n, b: 1n, out: 0n }, { a: 1n, out: 0n }, () => false)).toBe('Not a phantom output: Both inputs are bits, so the intended XOR has the output 0 here. A phantom output needs an input that is not a bit.');
    expect(explain(asAssignment(row), statement, weakXorRelation)).toBe('The repaired relation accepts it too: A phantom output must be rejected by the repaired relation, which also checks a(a − 1) = 0 and b(b − 1) = 0.');
  });

  it('stops the game on a wrong return type, a malformed value, an argument to info() or too many calls', async () => {
    const good = { a: fixture.games[0].a, b: fixture.games[0].b, out: '0' };
    expect(readAssignment(good)).toEqual(asAssignment(fixture.games[0]));
    expect(readAssignment({ a: '0', b: String(r - 1n), out: '1' })).toEqual({ a: 0n, b: r - 1n, out: 1n });
    for (const wrong of ['12', 7, null, [good.a, good.b, good.out], new Uint8Array(3)]) {
      expect(() => readAssignment(wrong)).toThrow(/must return a dictionary with the keys "a", "b" and "out"/);
    }
    expect(() => readAssignment({ a: '2', out: '0' })).toThrow(/exactly the keys "a", "b" and "out"\. Missing: "b"\.$/);
    expect(() => readAssignment({ ...good, c: '1' })).toThrow(/exactly the keys "a", "b" and "out"\. Not allowed: "c"\.$/);
    for (const value of [2, true, null, ['2'], new Uint8Array([2])]) {
      expect(() => readAssignment({ ...good, b: value })).toThrow('The value of "b" must be decimal text, such as "12345". Write str(b), not b.');
    }
    for (const value of ['', '-1', '+1', ' 1', '1 ', '007', '0x10', '1e3', '1.0', '1_000', '٣', '1\n']) {
      expect(() => readAssignment({ ...good, out: value })).toThrow('The value of "out" must be a whole number written with the digits 0 to 9, with no sign, spaces or leading zeros.');
    }
    for (const value of [fixture.r, String(r + 2n), '9'.repeat(MAX_DIGITS + 1), '1'.repeat(16_000)]) {
      expect(() => readAssignment({ ...good, a: value })).toThrow('The value of "a" must be smaller than r. Reduce it with % r.');
    }
    // The keys are checked before the values, and "a" before "b".
    expect(() => readAssignment({ a: 2, b: '-1' })).toThrow(/Missing: "out"/);
    expect(() => readAssignment({ a: '-1', b: 2, out: '0' })).toThrow(/"a" must be a whole number/);

    const game = createPhantomOutputChallenge({ statement: statementOf(fixture.games[0]) });
    await expect(game.oracles.info('a')).rejects.toThrow(/nothing between the parentheses/);
    await expect(game.oracles.info(null)).rejects.toThrow(/ended/);
    // oracle.info(None, None) and oracle.info(["a"]) arrive as lists that are not empty.
    for (const argument of [[null, null], ['a'], [[]]]) {
      await expect(createPhantomOutputChallenge().oracles.info(argument)).rejects.toThrow(/nothing between the parentheses/);
    }
    const busy = createPhantomOutputChallenge();
    for (let call = 0; call < INFO_LIMIT; call += 1) await busy.oracles.info([]);
    await expect(busy.oracles.info(null)).rejects.toThrow(/at most 8 calls/);
  });

  it('records the decisions of all three checks with the result', async () => {
    const row = fixture.games[3];
    const game = createPhantomOutputChallenge({ statement: statementOf(row) });
    const outcome = await play(game, { a: row.a, b: row.b, out: row.out });
    expect(outcome.record).toEqual({
      exercise: 'phantom-output',
      game_a: row.a,
      game_out: row.out,
      returned_a: row.a,
      returned_b: row.b,
      returned_out: row.out,
      weak_value: row.out,
      weak_relation: 'accept',
      intended_xor: 'no output',
      repaired_relation: 'reject',
      same_input: true,
      same_output: true,
    });
    const legitimate = createPhantomOutputChallenge({ statement: { a: 1n, out: 0n } });
    const lost = await play(legitimate, { a: '1', b: '1', out: '0' });
    expect(lost).toMatchObject({ won: false, title: 'Not a phantom output' });
    expect(lost.record).toMatchObject({ intended_xor: '0', repaired_relation: 'accept', weak_relation: 'accept' });
  });
});
