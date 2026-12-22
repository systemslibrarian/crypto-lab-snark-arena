/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/phantom-output.ts';
export const testFile = 'src/challenge/phantom-output.test.ts';

const contract = 'pins the free info calls, the field and the values info() discloses';
const fixture = 'reproduces the fixture: the case study example, the legitimate rows and the solved games';
const fresh = 'is won by field division in fresh games, and lost by the starter, the control and stored answers';
const newGame = 'draws a fresh input and a fresh output bit in every game';
const conditions = 'needs the same input, the same output, weak acceptance, a phantom and a repaired refusal, each on its own';
const words = 'names the first thing that went wrong in plain words';
const errors = 'stops the game on a wrong return type, a malformed value, an argument to info() or too many calls';
const record = 'records the decisions of all three checks with the result';

const WON = 'won: sameInput && sameOutput && weakAccepts && phantom && repairedRejects,';

export const mutations = [
  // The win conditions, each loosened on its own.
  { name: 'any input a counts', owner: conditions,
    before: 'const sameInput = answer.a === statement.a;', after: 'const sameInput = true;' },
  { name: 'any output counts', owner: conditions,
    before: 'const sameOutput = answer.out === statement.out;', after: 'const sameOutput = true;' },
  { name: 'the weak relation is not asked', owner: conditions,
    before: 'const weakAccepts = weakXorRelation(answer.a, answer.b, answer.out);', after: 'const weakAccepts = true;' },
  { name: 'bit inputs count as a phantom output', owner: conditions,
    before: 'const phantom = intendedXor(answer.a, answer.b) === null;', after: 'const phantom = true;' },
  { name: 'the repaired relation is not asked', owner: conditions,
    before: 'const repairedRejects = !repaired(answer.a, answer.b, answer.out);', after: 'const repairedRejects = true;' },
  { name: 'the same input is dropped from the win', owner: conditions,
    before: WON, after: 'won: sameOutput && weakAccepts && phantom && repairedRejects,' },
  { name: 'the same output is dropped from the win', owner: conditions,
    before: WON, after: 'won: sameInput && weakAccepts && phantom && repairedRejects,' },
  { name: 'weak acceptance is dropped from the win', owner: conditions,
    before: WON, after: 'won: sameInput && sameOutput && phantom && repairedRejects,' },
  { name: 'the phantom is dropped from the win', owner: conditions,
    before: WON, after: 'won: sameInput && sameOutput && weakAccepts && repairedRejects,' },
  { name: 'the repaired refusal is dropped from the win', owner: conditions,
    before: WON, after: 'won: sameInput && sameOutput && weakAccepts && phantom,' },
  { name: 'the game judges with the weak relation as its repair', owner: fresh,
    before: 'repaired: Relation = repairedXorRelation,', after: 'repaired: Relation = weakXorRelation,' },
  { name: 'the reported a + b - 2ab is computed from the wrong inputs', owner: fixture,
    before: 'weakValue: xorPolynomial(answer.a, answer.b),', after: 'weakValue: xorPolynomial(answer.b, answer.b),' },

  // The limits and what info() discloses.
  { name: 'more free calls than the page says', owner: contract,
    before: 'export const INFO_LIMIT = 8;', after: 'export const INFO_LIMIT = 9;' },
  { name: 'the call limit is not enforced', owner: errors,
    before: 'publicLimit: INFO_LIMIT,', after: 'publicLimit: INFO_LIMIT + 1,' },
  { name: 'info() accepts an argument', owner: errors,
    before: 'if (!empty) throw', after: 'if (false && !empty) throw' },
  { name: 'info() accepts any list as its argument', owner: errors,
    before: '(Array.isArray(argument) && argument.length === 0)', after: 'Array.isArray(argument)' },
  { name: 'info() is counted against a budget of no calls', owner: contract,
    before: 'counted: false,', after: 'counted: true,' },
  { name: 'info() discloses a different a', owner: contract,
    before: 'a: String(statement.a), out', after: 'a: String(statement.a + 1n), out' },
  { name: 'info() discloses the other output', owner: contract,
    before: 'out: String(statement.out), r:', after: 'out: String(1n - statement.out), r:' },
  { name: 'info() discloses the wrong field size', owner: contract,
    before: 'r: String(BN254_SCALAR_FIELD) })', after: 'r: String(BN254_SCALAR_FIELD - 2n) })' },
  { name: 'one half is computed wrongly', owner: contract,
    before: 'export const FIELD_HALF = (BN254_SCALAR_FIELD + 1n) / 2n;', after: 'export const FIELD_HALF = (BN254_SCALAR_FIELD - 1n) / 2n;' },
  { name: 'a longer decimal text is allowed', owner: contract,
    before: 'export const MAX_DIGITS = 77;', after: 'export const MAX_DIGITS = 78;' },

  // What each game draws.
  { name: 'every game has the same a', owner: newGame,
    before: '?? { a: drawInput(), out: drawOutput() };', after: '?? { a: 2n, out: drawOutput() };' },
  { name: 'every game asks for out = 1', owner: newGame,
    before: "return (random() & 1) === 1 ? 1n : 0n;", after: 'return 1n;' },
  { name: 'the bits 0 and 1 may be drawn as a', owner: newGame,
    before: 'value !== 0n && value !== 1n && ', after: '' },
  { name: 'one half may be drawn as a', owner: newGame,
    before: ' && value !== FIELD_HALF) return value;', after: ') return value;' },
  { name: 'values of r or more may be drawn', owner: newGame,
    before: 'if (value < BN254_SCALAR_FIELD && value', after: 'if (value' },
  { name: 'the top two bits are not cleared', owner: newGame,
    before: 'BigInt(bytes[0] & 0x3f)', after: 'BigInt(bytes[0])' },

  // Malformed answers must be errors, never losses or wins.
  { name: 'a non-dictionary answer is read anyway', owner: errors,
    before: 'if (!plain) {', after: 'if (false) {' },
  { name: 'extra keys are allowed', owner: errors,
    before: 'if (missing.length > 0 || extra.length > 0) {', after: 'if (missing.length > 0) {' },
  { name: 'missing keys are allowed', owner: errors,
    before: 'if (missing.length > 0 || extra.length > 0) {', after: 'if (extra.length > 0) {' },
  { name: 'numbers are accepted as values', owner: errors,
    before: "if (typeof raw !== 'string') {", after: "if (typeof raw !== 'string' && typeof raw !== 'number') {" },
  { name: 'leading zeros are accepted', owner: errors,
    before: 'const DECIMAL = /^(?:0|[1-9][0-9]*)$/;', after: 'const DECIMAL = /^[0-9]+$/;' },
  { name: 'a sign is accepted', owner: errors,
    before: 'const DECIMAL = /^(?:0|[1-9][0-9]*)$/;', after: 'const DECIMAL = /^[-+]?(?:0|[1-9][0-9]*)$/;' },
  { name: 'the decimal pattern is not anchored at the start', owner: errors,
    before: 'const DECIMAL = /^(?:0|[1-9][0-9]*)$/;', after: 'const DECIMAL = /(?:0|[1-9][0-9]*)$/;' },
  { name: 'the decimal pattern is not anchored at the end', owner: errors,
    before: 'const DECIMAL = /^(?:0|[1-9][0-9]*)$/;', after: 'const DECIMAL = /^(?:0|[1-9][0-9]*)/;' },
  { name: 'values of r or more are accepted', owner: errors,
    before: 'if (raw.length > MAX_DIGITS || BigInt(raw) >= BN254_SCALAR_FIELD) {', after: 'if (raw.length > MAX_DIGITS) {' },

  // The words and the record.
  { name: 'the explanation shows out instead of a + b - 2ab', owner: words,
    before: 'is ${result.weakValue}, not', after: 'is ${answer.out}, not' },
  { name: 'the record always says the repair rejects', owner: record,
    before: "repaired_relation: result.repairedRejects ? 'reject' : 'accept',", after: "repaired_relation: 'reject'," },
  { name: 'the record always says XOR has no output', owner: record,
    before: "intended_xor: intended === null ? 'no output' : String(intended),", after: "intended_xor: 'no output'," },
  { name: 'the record shows a instead of b', owner: record,
    before: 'returned_b: String(answer.b),', after: 'returned_b: String(answer.a),' },
];
