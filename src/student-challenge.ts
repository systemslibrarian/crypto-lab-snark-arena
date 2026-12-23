/**
 * The words and settings of the Challenge panel. The panel itself is a shared component; the
 * game and its rules are in challenge/phantom-output.ts.
 */

import 'crypto-lab-hidden-bit/experiments/style.css';
import {
  mountStudentWorkspace,
  type StudentExercise,
  type StudentWorkspace,
} from 'crypto-lab-hidden-bit/experiments';

import phantomSolution from '../python/solutions/phantom_output.py?raw';
import phantomStarter from '../python/starters/phantom_output.py?raw';
import { INFO_LIMIT, createPhantomOutputChallenge, type Assignment } from './challenge/phantom-output';

/** The shared panel can also run JavaScript. This lab offers Python only, so this is never shown. */
const UNUSED_JAVASCRIPT = 'async function attack() { return {}; }';

const API_HINT =
  'def build_input(oracle) -> dict. Call oracle.info() with nothing between the parentheses. It returns a dictionary with "a" (this game’s public input, not a bit), "out" ("0" or "1") and "r" (the field size), all as decimal text. Return {"a": ..., "b": ..., "out": ...} with three decimal texts, for example str(b).';

/** The shared quick reference says that build_input() returns bytes. Here it returns a dictionary of texts. */
export const QUICK_REFERENCE =
  'In this lab, <code>build_input(oracle)</code> returns a dictionary of decimal texts, for example <code>return {"a": str(a), "b": str(b), "out": str(out)}</code>. Turn a text into a number with <code>int(text)</code>. <code>x % r</code> reduces a number modulo r, and <code>pow(x, -1, r)</code> is the inverse of x modulo r.';

const READING = [
  { href: 'https://eprint.iacr.org/2025/2120', label: 'Kolozyan et al., ePrint 2025/2120: the paper that the case study above adapts' },
  { href: 'https://doi.org/10.1007/978-3-662-49896-5_11', label: 'Groth, EUROCRYPT 2016: the proof system that both circuits use' },
];

export const phantomOutput: StudentExercise<Assignment> = {
  id: 'phantom-output',
  label: 'Make the weak relation claim an XOR output for an input that is not a bit',
  description:
    'The weak relation checks only out = a + b − 2ab in the BN254 scalar field. The repaired relation also checks that a and b are bits.',
  inputHint:
    'Return a dictionary with the keys "a", "b" and "out". Each value is decimal text of a whole number from 0 to r − 1: digits only, no sign, no leading zeros. Keep the game’s a and out, and choose b.',
  apiHint: API_HINT,
  metric: {
    kind: 'build',
    explanation:
      'Success is the share of fresh games you won. A game counts as won only when your assignment keeps the game’s a and out, the lab’s weak relation accepts it, a and b are not both bits, and the lab’s repaired relation rejects it. The result is about the two small XOR relations in this lab. It says nothing about any real circuit.',
  },
  card: {
    construction:
      'The case study above has two circuits over the BN254 scalar field, whose size is r, a 254-bit prime. The weak circuit checks only out = a + b − 2ab. The repaired circuit also checks a(a − 1) = 0 and b(b − 1) = 0. The intended computation, XOR, is defined only for the bits 0 and 1.',
    game:
      'Each game gives you a public input a that is not a bit, and an output out that is 0 or 1. Return the assignment (a, b, out). You win when it keeps that a and that out, the weak relation accepts it, a and b are not both bits (so XOR has no output), and the repaired relation rejects it. The game judges with the lab’s relation functions, which check the same equations as the two circuits. It does not make a Groth16 proof in each game.',
    budget: `Reading the game’s values is free, and you may do it up to ${INFO_LIMIT} times. You return one assignment per game.`,
    predict:
      'Before you run anything, decide how many values of b make the weak relation accept, for one fixed a and out. Then decide how often the repaired relation can accept an assignment whose a is not a bit.',
    notes: [
      'An honest Groth16 prover can prove any assignment that satisfies the circuit’s equations. The case study shows a real, unmodified proof for a = b = 2.',
    ],
    links: READING,
  },
  starter: UNUSED_JAVASCRIPT,
  python: { starter: phantomStarter, apiHint: API_HINT },
  worked: {
    source: UNUSED_JAVASCRIPT,
    pythonSource: phantomSolution,
    title: 'Solve the weak equation for b in the field',
    prediction: 'Every fresh game is won: 100% success.',
    explanation:
      'Write the weak equation as out = a + b(1 − 2a). For a fixed a it is linear in b, so b = (out − a) / (1 − 2a), and division in the field means multiplying by the inverse modulo r. The game never gives a = 1/2, where 1 − 2a = 0, so there is always exactly one such b, for out = 0 and for out = 1. So the weak relation can claim a believable 0 or 1 for an input on which XOR has no output. The repaired relation also requires a(a − 1) = 0 and b(b − 1) = 0. Because a is not a bit, no b can satisfy that, and the same assignment is rejected.',
  },
  createGame: () => createPhantomOutputChallenge(),
};

export function mountSnarkArenaChallenge(panel: HTMLElement): StudentWorkspace {
  panel.classList.add('student-workspace');
  return mountStudentWorkspace(panel, {
    exercises: [phantomOutput],
    kind: 'Build',
    level: 'Advanced',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    goal: 'Build an assignment that the weak XOR relation accepts and the repaired relation rejects.',
    intro:
      'The constraint-gap case study above makes a real proof for a = b = 2, where the weak circuit claims the output −4 mod r. Now you write this attack yourself in Python: each game fixes one input and a believable output, 0 or 1, and your program finds the other input. The result is a phantom output, an output for inputs on which XOR has no output. The weak relation accepts it because it checks only the formula, and the repaired relation rejects it because it also checks that the inputs are bits.',
    rules:
      'Every game draws a new public input a, which is not a bit, and a new output out, 0 or 1. You win a game when your assignment keeps that a and that out, the weak relation accepts it, a and b are not both bits, and the repaired relation rejects it. An exception, a wrong return type, a malformed value, an argument to oracle.info(), a 9th call to it or a timeout stops the run as an error. It is never counted as a win.',
    runtimeHint:
      'Every game starts your program again from the beginning, with a new a and a new out. Your Python runs inside this page, in a separate worker. A program that needs more than 4 seconds is stopped, and the next run starts clean.',
    traceHint:
      'This shows the values that your program received. The game keeps nothing hidden from your program: everything it needs is public.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Before you write code, show on paper that a + b − 2ab equals XOR when a and b are 0 or 1.',
        'Run the starter without changing it and explain why b = 0 never works when a is not a bit.',
        'Solve the weak equation for b and measure your success. Compare it with your prediction.',
        'Explain why the repaired relation rejects every assignment that you built, whatever b is.',
        'Name the two constraints that the weak circuit is missing, and say why a check in the browser alone would not replace them.',
      ],
      handIn: 'Hand in your program, the exported results and two sentences that answer the last step.',
    },
    defaultTrials: 10,
    maxTrials: 20,
    pythonKit: { href: 'snark-arena-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'snark-arena-challenge.json',
    onMount: (mounted) => {
      const downloadLinks = mounted.querySelectorAll('#student-python-kit a, #student-python-fallback a')
      if (downloadLinks.length > 0) {
        const notice = document.createElement('p')
        notice.id = 'student-native-kit-notice'
        notice.className = 'scope-note'
        notice.textContent = 'Native Python kit: Run only your own or trusted Python files. The kit runs them with your local account’s permissions.'
        const downloadGroup = mounted.querySelector('#student-python-kit')
        downloadGroup?.before(notice)
        downloadLinks.forEach(link => {
          const descriptions = link.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? []
          link.setAttribute('aria-describedby', [...descriptions, notice.id].join(' '))
        })
      }
      for (const item of mounted.querySelectorAll('#student-python-reference li')) {
        const text = item.textContent ?? '';
        if (text.includes('serialized bytes')) item.innerHTML = QUICK_REFERENCE;
        else if (text.includes('byte format on the card')) item.remove();
      }
    },
  });
}
