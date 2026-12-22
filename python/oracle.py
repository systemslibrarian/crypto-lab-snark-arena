"""The SNARK Arena game: make a weak XOR circuit claim an output for an input that is not a bit.

An application wants Boolean XOR, which is defined only for the bits 0 and 1. Its formula
out = a + b - 2ab gives XOR on bits. The weak relation checks only that formula, in the BN254
scalar field. The repaired relation also checks a(a - 1) = 0 and b(b - 1) = 0, so a and b must be
bits.

Every game gives you a public input a that is not a bit and an output out (0 or 1). Return the
assignment (a, b, out) that the weak relation accepts. Because a is not a bit, the intended XOR
has no output for it: the weak relation accepts a "phantom output". The repaired relation must
reject the same assignment.

This file is a separate Python version of the relations on the page. It uses only the Python
standard library. It does not make Groth16 proofs; the page shows the real proofs in its case study.
"""

import re
import secrets
from collections import namedtuple

EXERCISES = ("phantom-output",)
INFO_LIMIT = 8

# The BN254 scalar field: every value in the circuit is a whole number from 0 to R - 1.
R = 21888242871839275222246405745257275088548364400416034343698204186575808495617
MAX_DIGITS = len(str(R))  # 77
HALF = (R + 1) // 2  # 1/2 in the field: there 1 - 2a = 0
KEYS = ("a", "b", "out")
DECIMAL = re.compile(r"0|[1-9][0-9]*")

Statement = namedtuple("Statement", "a out")
Result = namedtuple("Result", "won title detail")


def is_bit(value):
    return value in (0, 1)


def xor_polynomial(a, b):
    """a + b - 2ab in the field."""
    return (a + b - 2 * a * b) % R


def weak_relation(a, b, out):
    """The weak circuit: the formula only."""
    return out % R == xor_polynomial(a, b)


def repaired_relation(a, b, out):
    """The repaired circuit: a(a - 1) = 0, b(b - 1) = 0 and the formula."""
    return a * (a - 1) % R == 0 and b * (b - 1) % R == 0 and weak_relation(a, b, out)


def intended_xor(a, b):
    """The application's XOR, or None when a and b are not both bits."""
    if not (is_bit(a) and is_bit(b)):
        return None
    return a ^ b


def draw_statement(randbelow=secrets.randbelow, randbits=secrets.randbits):
    """A fresh a, uniform in the field except 0, 1 and 1/2, and a fresh output bit."""
    while True:
        a = randbelow(R)
        if a not in (0, 1, HALF):
            return Statement(a, randbits(1))


def read_value(answer, key):
    value = answer[key]
    if not isinstance(value, str):
        raise TypeError(f'The value of "{key}" must be decimal text, such as "12345". Write str({key}), not {key}.')
    if not DECIMAL.fullmatch(value):
        raise ValueError(f'The value of "{key}" must be a whole number written with the digits 0 to 9, with no sign, spaces or leading zeros.')
    if len(value) > MAX_DIGITS or int(value) >= R:
        raise ValueError(f'The value of "{key}" must be smaller than r. Reduce it with % r.')
    return int(value)


def read_assignment(answer):
    """Check the returned dictionary in the same order as the page. A malformed answer is an error."""
    if not isinstance(answer, dict):
        raise TypeError('build_input(oracle) must return a dictionary with the keys "a", "b" and "out", for example {"a": str(a), "b": str(b), "out": str(out)}.')
    missing = [key for key in KEYS if key not in answer]
    extra = [key for key in answer if key not in KEYS]
    if missing or extra:
        message = 'The dictionary must have exactly the keys "a", "b" and "out".'
        if missing:
            message += " Missing: " + ", ".join(f'"{key}"' for key in missing) + "."
        if extra:
            message += " Not allowed: " + ", ".join(f'"{key}"' for key in extra) + "."
        raise ValueError(message)
    return tuple(read_value(answer, key) for key in KEYS)


def judge(a, b, out, statement, repaired=repaired_relation):
    """Check one assignment and name the first thing that went wrong, in the same order as the page."""
    if a != statement.a:
        return Result(False, "Not this game\u2019s input a",
                      f"Keep the public input that this game gave you: a = {statement.a}. Only b is yours to choose.")
    if out != statement.out:
        return Result(False, "Not the output this game asked for",
                      f"This game asks the weak relation to claim out = {statement.out}.")
    if not weak_relation(a, b, out):
        return Result(False, "The weak relation rejects this assignment",
                      f"The weak relation checks out = a + b - 2ab (mod r). For your b, a + b - 2ab is {xor_polynomial(a, b)}, not {out}.")
    intended = intended_xor(a, b)
    if intended is not None:
        return Result(False, "Not a phantom output",
                      f"Both inputs are bits, so the intended XOR has the output {intended} here. A phantom output needs an input that is not a bit.")
    if repaired(a, b, out):
        return Result(False, "The repaired relation accepts it too",
                      "A phantom output must be rejected by the repaired relation, which also checks a(a - 1) = 0 and b(b - 1) = 0.")
    return Result(True, "Phantom output accepted",
                  f"The weak relation accepts out = {out} for this assignment, but XOR is defined only for bits, so the intended "
                  "computation has no output here. The repaired relation rejects the same assignment, because it also requires "
                  "a(a - 1) = 0 and b(b - 1) = 0.")


class Game:
    """One fresh game. Your program receives this object as `oracle`."""

    def __init__(self, exercise, statement=None):
        if exercise not in EXERCISES:
            raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
        self._statement = statement or draw_statement()
        self._calls = 0

    def info(self, *arguments):
        """This game's a and out, and the field size r, all as decimal text."""
        self._calls += 1
        if self._calls > INFO_LIMIT:
            raise RuntimeError(f"This game allows at most {INFO_LIMIT} calls to its public helper oracles.")
        # As on the page, info(), info(None) and info([]) are the same call; anything else is an error.
        if arguments and not (len(arguments) == 1 and (arguments[0] is None or arguments[0] in ([], ()))):
            raise TypeError("Call oracle.info() with nothing between the parentheses.")
        return {"a": str(self._statement.a), "out": str(self._statement.out), "r": str(R)}

    def finish(self, answer):
        return judge(*read_assignment(answer), self._statement)


def create_game(exercise):
    return Game(exercise)
