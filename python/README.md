# SNARK Arena Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-snark-arena/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

Run only your own or trusted Python files. The native kit runs them with your local account’s
permissions, including access to files and the network available to that account.

1. Open `starters/phantom_output.py` and read it. It already reads the game's values for you.
2. Run it. It sets b to 0, so it wins no games yet.

   ```sh
   python3 run_game.py starters/phantom_output.py
   ```

3. Change the program until it wins every game.

On Windows, type `py` instead of `python3`.

## The exercise

An application wants XOR of two bits a and b. The formula `out = a + b - 2ab` gives XOR when a and
b are 0 or 1. The **weak relation** checks only this formula, in the field of whole numbers modulo

    r = 21888242871839275222246405745257275088548364400416034343698204186575808495617

(the BN254 scalar field that the page's Groth16 circuits use). The **repaired relation** also
checks `a(a - 1) = 0` and `b(b - 1) = 0`, so a and b must be bits.

| Your program receives | It must return |
| --- | --- |
| `oracle.info()`: a dictionary with `"a"` (a public input that is not a bit), `"out"` (`"0"` or `"1"`) and `"r"`, all as decimal text | a dictionary `{"a": ..., "b": ..., "out": ...}` with three decimal texts |

Every game draws a new `a`, a whole number from 2 to r - 1 (never (r + 1)/2), and a new `out`.
You win a game when all of these hold:

1. your `"a"` is this game's a;
2. your `"out"` is this game's out;
3. the weak relation accepts the assignment: `out = a + b - 2ab (mod r)`;
4. a and b are not both bits, so the intended XOR has no output: this is a **phantom output**;
5. the repaired relation rejects the same assignment.

Write every value as decimal text, for example `str(b)`: digits 0 to 9 only, no sign, no spaces,
no leading zeros, and smaller than r. The numbers are too large to send as Python `int` values.
You may call `oracle.info()` up to 8 times per game, with nothing between the parentheses. A
wrong return type, a malformed value, a 9th call or an argument to `info()` stops the run as an
error, never as a win.

The game judges your assignment with these relations. It does not make a Groth16 proof in each
game. An honest Groth16 prover can prove any assignment that satisfies a circuit's equations, and
the page's case study shows this with a real proof for a = b = 2.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

Your program runs in a separate Python process. The runner keeps the game state and exposes the
oracle methods through the classroom interface. The file you select still runs with your local
account’s permissions, including its access to files and the network. Run only your own or
trusted Python files.

Your program may use 4 seconds for each game. An error, a broken rule or more time than that ends
the whole run. Stopped games are excluded from the win and loss counts.

## What is in the kit

- `starters/phantom_output.py`: the program for you to finish.
- `solutions/phantom_output.py`: one worked answer. Try it yourself first.
- `oracle.py`: the two relations, the intended XOR and the rules of the game.
- `run_game.py`: plays the games and counts the wins.
- `labkit/separate_process.py`: runs your program in its own process.
- `labkit/`: small helper functions. You do not need to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

These relations are small teaching programs. In a real circuit, every condition that the
application needs must be a constraint of the circuit itself.
