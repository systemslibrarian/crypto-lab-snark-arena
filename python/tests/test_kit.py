"""Checks for the take-home kit. Run from this folder's parent: python3 -m unittest discover -s tests"""

import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True

import oracle  # noqa: E402
import run_game  # noqa: E402

FIXTURE = json.loads((ROOT / "fixtures" / "phantom-output.json").read_text(encoding="utf-8"))
EXERCISE = "phantom-output"


def row(entry):
    return int(entry["a"]), int(entry["b"]), int(entry["out"])


def statement(entry):
    return oracle.Statement(int(entry["a"]), int(entry["out"]))


def text(a, b, out):
    return {"a": str(a), "b": str(b), "out": str(out)}


def program(folder):
    return run_game.load_program(ROOT / folder / "phantom_output.py")


class FixtureTests(unittest.TestCase):
    def test_field_constants_and_the_case_study_example_are_reproduced(self):
        self.assertEqual(str(oracle.R), FIXTURE["r"])
        self.assertEqual(hex(oracle.R), FIXTURE["r_hex"])
        self.assertEqual(str(oracle.HALF), FIXTURE["half"])
        self.assertEqual(oracle.MAX_DIGITS, 77)
        a, b, out = row(FIXTURE["paper"])
        self.assertTrue(oracle.weak_relation(a, b, out))
        self.assertIsNone(oracle.intended_xor(a, b))
        self.assertFalse(oracle.repaired_relation(a, b, out))
        # Each input is checked: only b is not a bit here, and only a there.
        self.assertTrue(oracle.weak_relation(0, 2, 2) and oracle.weak_relation(2, 0, 2))
        self.assertFalse(oracle.repaired_relation(0, 2, 2) or oracle.repaired_relation(2, 0, 2))
        for entry in FIXTURE["legitimate"]:
            a, b, out = row(entry)
            self.assertTrue(oracle.weak_relation(a, b, out) and oracle.repaired_relation(a, b, out))
            self.assertEqual(oracle.intended_xor(a, b), out)

    def test_the_solved_games_win_and_a_wrong_b_does_not(self):
        for entry in FIXTURE["games"]:
            self.assertTrue(oracle.judge(*row(entry), statement(entry)).won, entry)
        wrong = FIXTURE["wrong"]
        result = oracle.judge(*row(wrong), statement(wrong))
        self.assertEqual(result.title, "The weak relation rejects this assignment")
        self.assertIn(f"a + b - 2ab is {wrong['weak_value']}, not 0.", result.detail)

    def test_the_draw_skips_0_1_and_one_half(self):
        values, bounds = iter([0, 1, oracle.HALF, 5]), []
        self.assertEqual(oracle.draw_statement(lambda bound: bounds.append(bound) or next(values), lambda bits: 1), (5, 1))
        # a is drawn from the whole field, every time.
        self.assertEqual(bounds, [oracle.R] * 4)


class GameTests(unittest.TestCase):
    def test_each_win_condition_matters_on_its_own(self):
        entry = FIXTURE["games"][2]
        given = statement(entry)
        a, b, out = row(entry)

        def title(a, b, out, given=given, **options):
            return oracle.judge(a, b, out, given, **options).title

        self.assertEqual(title(a, b, out), "Phantom output accepted")
        other_a = a + 1
        other_b = (out - other_a) * pow(1 - 2 * other_a, -1, oracle.R) % oracle.R
        self.assertEqual(title(other_a, other_b, out), "Not this game\u2019s input a")
        flipped = (1 - out - a) * pow(1 - 2 * a, -1, oracle.R) % oracle.R
        self.assertEqual(title(a, flipped, 1 - out), "Not the output this game asked for")
        self.assertEqual(title(a, (b + 1) % oracle.R, out), "The weak relation rejects this assignment")
        self.assertEqual(title(1, 1, 0, oracle.Statement(1, 0), repaired=lambda *_: False), "Not a phantom output")
        self.assertEqual(title(a, b, out, repaired=oracle.weak_relation), "The repaired relation accepts it too")

    def test_info_gives_public_values_only_and_every_game_is_new(self):
        first, second = oracle.create_game(EXERCISE), oracle.create_game(EXERCISE)
        facts = first.info()
        self.assertEqual(set(facts), {"a", "out", "r"})
        self.assertEqual(facts["r"], FIXTURE["r"])
        self.assertEqual(first.info(), facts)
        self.assertNotEqual(facts["a"], second.info()["a"])
        outs = {oracle.create_game(EXERCISE).info()["out"] for _ in range(64)}
        self.assertEqual(outs, {"0", "1"})
        for _ in range(64):
            self.assertNotIn(oracle.create_game(EXERCISE)._statement.a, (0, 1, oracle.HALF))
        fixed = oracle.Game(EXERCISE, statement(FIXTURE["games"][1])).info()
        self.assertEqual(fixed, {"a": FIXTURE["games"][1]["a"], "out": "1", "r": FIXTURE["r"]})

    def test_wrong_answers_arguments_and_extra_calls_stop_the_game(self):
        entry = FIXTURE["games"][0]
        good = text(*row(entry))
        game = lambda: oracle.Game(EXERCISE, statement(entry))  # noqa: E731
        self.assertTrue(game().finish(good).won)
        for wrong in ("12", 7, None, [good["a"], good["b"], good["out"]], (good["a"], good["b"], good["out"]), b"abc"):
            with self.assertRaisesRegex(TypeError, 'must return a dictionary with the keys "a", "b" and "out"'):
                game().finish(wrong)
        with self.assertRaisesRegex(ValueError, 'Missing: "b"\\.$'):
            game().finish({"a": "2", "out": "0"})
        with self.assertRaisesRegex(ValueError, 'Not allowed: "c"\\.$'):
            game().finish({**good, "c": "1"})
        for value in (2, True, None, ["2"], b"2"):
            with self.assertRaisesRegex(TypeError, 'The value of "b" must be decimal text'):
                game().finish({**good, "b": value})
        for value in ("", "-1", "+1", " 1", "1 ", "007", "0x10", "1e3", "1.0", "1_000", "\u0663", "1\n"):
            with self.assertRaisesRegex(ValueError, 'The value of "out" must be a whole number'):
                game().finish({**good, "out": value})
        for value in (FIXTURE["r"], str(oracle.R + 2), "9" * 78, "1" * 16000):
            with self.assertRaisesRegex(ValueError, 'The value of "a" must be smaller than r'):
                game().finish({**good, "a": value})
        with self.assertRaisesRegex(ValueError, 'Missing: "out"'):
            game().finish({"a": 2, "b": "-1"})
        with self.assertRaisesRegex(ValueError, '"a" must be a whole number'):
            game().finish({"a": "-1", "b": 2, "out": "0"})

        for empty in ((), (None,), ([],), ((),)):
            self.assertEqual(game().info(*empty)["r"], FIXTURE["r"])
        for argument in (("a",), (None, None), (0,), (b"",), (["a"],), ([None],), ([[]],)):
            with self.assertRaisesRegex(TypeError, "nothing between the parentheses"):
                game().info(*argument)
        busy = game()
        for _ in range(oracle.INFO_LIMIT):
            busy.info()
        with self.assertRaisesRegex(RuntimeError, "at most 8 calls"):
            busy.info()


class ProgramTests(unittest.TestCase):
    def test_the_solution_wins_fresh_games_and_the_starter_and_control_do_not(self):
        start = program("solutions")
        for _ in range(4):
            self.assertTrue(run_game.play(start(), EXERCISE).won)
        source = (ROOT / "solutions" / "phantom_output.py").read_text(encoding="utf-8")
        control = source.replace("b = (out - a) * pow(1 - 2 * a, -1, r) % r", "b = (out - a) // (1 - 2 * a) % r")
        self.assertNotEqual(control, source)
        namespace = {}
        exec(compile(control, "control", "exec"), namespace)
        for start_name, starter in (("starter", program("starters")), ("control", lambda: namespace["build_input"])):
            for _ in range(4):
                result = run_game.play(starter(), EXERCISE)
                self.assertEqual(result.title, "The weak relation rejects this assignment", start_name)

    def test_stored_answers_and_caught_rule_breaks_do_not_win(self):
        stored = lambda: lambda oracle_: dict(FIXTURE["paper"])  # noqa: E731
        self.assertEqual(run_game.play(stored(), EXERCISE).title, "Not this game\u2019s input a")

        def greedy(oracle_):
            for _ in range(9):
                try:
                    oracle_.info()
                except RuntimeError:
                    pass
            return dict(FIXTURE["paper"])

        with self.assertRaisesRegex(RuntimeError, "at most 8 calls"):
            run_game.play(greedy, EXERCISE)
        with self.assertRaisesRegex(AttributeError, "no method 'finish'"):
            run_game.play(lambda oracle_: oracle_.finish({}), EXERCISE)

    def test_the_command_line_picks_the_exercise_and_counts(self):
        for folder, line in (("solutions", "phantom-output: 2/2 wins"), ("starters", "phantom-output: 0/2 wins")):
            command = [sys.executable, "-B", str(ROOT / "run_game.py"), str(ROOT / folder / "phantom_output.py"), "--trials", "2"]
            done = subprocess.run(command, capture_output=True, text=True, check=True)
            self.assertIn(line, done.stdout)


if __name__ == "__main__":
    unittest.main()
