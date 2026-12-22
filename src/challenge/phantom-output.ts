/**
 * Challenge game: make the weak XOR relation claim a chosen output for an input that is not a bit.
 *
 * Every game draws a fresh public input a (a BN254 scalar-field element that is not 0 or 1) and a
 * fresh claimed output out (0 or 1). The student returns the whole public assignment (a, b, out).
 * The answer is judged with the lab's own relation functions from ../crypto/constraint-gap.ts:
 * the weak relation must accept it, the intended XOR must have no output for it, and the repaired
 * relation must reject it. Nothing here re-implements those rules.
 *
 * The game does not make a Groth16 proof in every game. The relation functions check the same
 * equations as the two circuits, and the case study above the Challenge shows the real proofs.
 */

import {
  createBudgetedGame,
  type KitJudgement,
  type StudentGame,
  type WireValue,
} from 'crypto-lab-hidden-bit/experiments';

import {
  BN254_SCALAR_FIELD,
  intendedXor,
  repairedXorRelation,
  weakXorRelation,
  xorPolynomial,
} from '../crypto/constraint-gap';

/** `oracle.info()` is free and always returns the same values within one game. */
export const INFO_LIMIT = 8;
/** r has 77 decimal digits, so no field element needs more. */
export const MAX_DIGITS = 77;
/** 1/2 in the field. There 1 − 2a = 0, and no b makes the weak relation claim 0 or 1. */
export const FIELD_HALF = (BN254_SCALAR_FIELD + 1n) / 2n;
/** The keys of the returned dictionary, in the order they are checked. */
export const KEYS = ['a', 'b', 'out'] as const;

/** What one game fixes: the public input a and the output the weak relation must claim. */
export interface PhantomStatement {
  readonly a: bigint;
  readonly out: 0n | 1n;
}

/** The public assignment that the student returns. */
export interface Assignment {
  readonly a: bigint;
  readonly b: bigint;
  readonly out: bigint;
}

export interface PhantomEvaluation {
  /** The assignment keeps this game's public input a. */
  readonly sameInput: boolean;
  /** The assignment claims the output this game asked for. */
  readonly sameOutput: boolean;
  /** The weak relation (equation only) accepts the assignment. */
  readonly weakAccepts: boolean;
  /** The intended XOR has no output: a and b are not both bits. */
  readonly phantom: boolean;
  /** The repaired relation (equation and bit checks) rejects the same assignment. */
  readonly repairedRejects: boolean;
  readonly won: boolean;
  /** a + b − 2ab in the field, which the weak relation compares with out. */
  readonly weakValue: bigint;
}

type Relation = (a: bigint, b: bigint, out: bigint) => boolean;

/** 32 bytes of crypto randomness. Tests may pass a fixed source instead. */
export type ByteSource = () => Uint8Array;
const cryptoBytes: ByteSource = () => globalThis.crypto.getRandomValues(new Uint8Array(32));

/** A uniform field element that is not 0, 1 or 1/2: clear the top two bits and draw again when out of range. */
export function drawInput(random: ByteSource = cryptoBytes): bigint {
  for (;;) {
    const bytes = random();
    if (bytes.length !== 32) throw new Error('the input draw needs 32 random bytes');
    let value = BigInt(bytes[0] & 0x3f);
    for (const byte of bytes.subarray(1)) value = (value << 8n) | BigInt(byte);
    if (value < BN254_SCALAR_FIELD && value !== 0n && value !== 1n && value !== FIELD_HALF) return value;
  }
}

/** A fair bit for the claimed output. */
export function drawOutput(random: () => number = () => globalThis.crypto.getRandomValues(new Uint8Array(1))[0]): 0n | 1n {
  return (random() & 1) === 1 ? 1n : 0n;
}

/** Judge one assignment with the lab's relations and state each win condition separately. */
export function evaluatePhantom(
  answer: Assignment,
  statement: PhantomStatement,
  repaired: Relation = repairedXorRelation,
): PhantomEvaluation {
  const sameInput = answer.a === statement.a;
  const sameOutput = answer.out === statement.out;
  const weakAccepts = weakXorRelation(answer.a, answer.b, answer.out);
  const phantom = intendedXor(answer.a, answer.b) === null;
  const repairedRejects = !repaired(answer.a, answer.b, answer.out);
  return {
    sameInput,
    sameOutput,
    weakAccepts,
    phantom,
    repairedRejects,
    won: sameInput && sameOutput && weakAccepts && phantom && repairedRejects,
    weakValue: xorPolynomial(answer.a, answer.b),
  };
}

/** Say what happened in plain words, naming the first condition that failed. */
export function explainPhantom(
  result: PhantomEvaluation,
  answer: Assignment,
  statement: PhantomStatement,
): { readonly title: string; readonly detail: string } {
  if (result.won) {
    return {
      title: 'Phantom output accepted',
      detail: `The weak relation accepts out = ${answer.out} for this assignment, but XOR is defined only for bits, so the intended computation has no output here. The repaired relation rejects the same assignment, because it also requires a(a − 1) = 0 and b(b − 1) = 0.`,
    };
  }
  if (!result.sameInput) {
    return {
      title: 'Not this game’s input a',
      detail: `Keep the public input that this game gave you: a = ${statement.a}. Only b is yours to choose.`,
    };
  }
  if (!result.sameOutput) {
    return {
      title: 'Not the output this game asked for',
      detail: `This game asks the weak relation to claim out = ${statement.out}.`,
    };
  }
  if (!result.weakAccepts) {
    return {
      title: 'The weak relation rejects this assignment',
      detail: `The weak relation checks out = a + b − 2ab (mod r). For your b, a + b − 2ab is ${result.weakValue}, not ${answer.out}.`,
    };
  }
  if (!result.phantom) {
    return {
      title: 'Not a phantom output',
      detail: `Both inputs are bits, so the intended XOR has the output ${intendedXor(answer.a, answer.b)} here. A phantom output needs an input that is not a bit.`,
    };
  }
  return {
    title: 'The repaired relation accepts it too',
    detail: 'A phantom output must be rejected by the repaired relation, which also checks a(a − 1) = 0 and b(b − 1) = 0.',
  };
}

const DECIMAL = /^(?:0|[1-9][0-9]*)$/;

function readValue(record: Record<string, unknown>, key: (typeof KEYS)[number]): bigint {
  const raw = record[key];
  if (typeof raw !== 'string') {
    throw new Error(`The value of "${key}" must be decimal text, such as "12345". Write str(${key}), not ${key}.`);
  }
  if (!DECIMAL.test(raw)) {
    throw new Error(`The value of "${key}" must be a whole number written with the digits 0 to 9, with no sign, spaces or leading zeros.`);
  }
  if (raw.length > MAX_DIGITS || BigInt(raw) >= BN254_SCALAR_FIELD) {
    throw new Error(`The value of "${key}" must be smaller than r. Reduce it with % r.`);
  }
  return BigInt(raw);
}

/** Read the returned dictionary. Anything malformed ends the run as an error, never as a loss. */
export function readAssignment(raw: unknown): Assignment {
  const plain = raw !== null && typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Uint8Array)
    && (Object.getPrototypeOf(raw) === Object.prototype || Object.getPrototypeOf(raw) === null);
  if (!plain) {
    throw new Error('build_input(oracle) must return a dictionary with the keys "a", "b" and "out", for example {"a": str(a), "b": str(b), "out": str(out)}.');
  }
  const record = raw as Record<string, unknown>;
  const keys = Reflect.ownKeys(record).map(String);
  const missing = KEYS.filter((key) => !keys.includes(key));
  const extra = keys.filter((key) => !(KEYS as readonly string[]).includes(key));
  if (missing.length > 0 || extra.length > 0) {
    const list = (names: readonly string[]): string => names.map((name) => `"${name}"`).join(', ');
    throw new Error(`The dictionary must have exactly the keys "a", "b" and "out".${missing.length ? ` Missing: ${list(missing)}.` : ''}${extra.length ? ` Not allowed: ${list(extra)}.` : ''}`);
  }
  return { a: readValue(record, 'a'), b: readValue(record, 'b'), out: readValue(record, 'out') };
}

export interface PhantomOutputOptions {
  /** A fixed statement for tests. Real games always draw a new one. */
  readonly statement?: PhantomStatement;
}

/** One fresh game for the browser Challenge. */
export function createPhantomOutputChallenge(options: PhantomOutputOptions = {}): StudentGame<Assignment> {
  const statement = options.statement ?? { a: drawInput(), out: drawOutput() };
  const info = (): WireValue => ({ a: String(statement.a), out: String(statement.out), r: String(BN254_SCALAR_FIELD) });

  return createBudgetedGame<Assignment>({
    budget: 0,
    publicLimit: INFO_LIMIT,
    methods: {
      info: {
        counted: false,
        run(argument: unknown): WireValue {
          const empty = argument === null || argument === undefined || (Array.isArray(argument) && argument.length === 0);
          if (!empty) throw new Error('Call oracle.info() with nothing between the parentheses.');
          return info();
        },
      },
    },
    parseResult: readAssignment,
    judge(answer: Assignment): KitJudgement {
      const result = evaluatePhantom(answer, statement);
      const intended = intendedXor(answer.a, answer.b);
      return {
        won: result.won,
        ...explainPhantom(result, answer, statement),
        record: {
          exercise: 'phantom-output',
          game_a: String(statement.a),
          game_out: String(statement.out),
          returned_a: String(answer.a),
          returned_b: String(answer.b),
          returned_out: String(answer.out),
          weak_value: String(result.weakValue),
          weak_relation: result.weakAccepts ? 'accept' : 'reject',
          intended_xor: intended === null ? 'no output' : String(intended),
          repaired_relation: result.repairedRejects ? 'reject' : 'accept',
          same_input: result.sameInput,
          same_output: result.sameOutput,
        },
      };
    },
  });
}
