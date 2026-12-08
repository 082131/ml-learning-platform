// Code for "Evaluating a fine-tune". The explorers use src/lib/finetune/evalstats.ts (unit-tested): Wilson intervals
// for win rates, sample sizes, order-swapped judging and a regression gate. evaluate.py runs under CPython 3.13 and
// Pyodide (checked by python-outputs.test.ts). regression.sh uses lm-evaluation-harness's documented CLI and is not
// run here.
import { gateExperiment, winRateExperiment } from '@/lib/finetune/experiments';
import type { CodeExample } from '@/lib/types';

export const winRateDef = winRateExperiment('ft-win-rate');
export const gate = gateExperiment('ft-gate');

export const evaluatePy: CodeExample = {
  id: 'ft-evaluate-py',
  language: 'python',
  run: 'pyodide',
  source: `import math

def wilson(successes, n, z=1.96):
    p = successes / n
    center = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return center - half, center + half

# 1. Win rate against the base model, with a 95% interval (ties count as half a win)
for wins, losses, ties in [(29, 16, 5), (58, 32, 10), (290, 160, 50)]:
    n = wins + losses + ties
    rate = (wins + ties / 2) / n
    low, high = wilson(wins + ties / 2, n)
    verdict = "better" if low > 0.5 else "worse" if high < 0.5 else "unclear"
    print(f"n={n:>3}: win rate {rate:.0%}, 95% interval {low:.1%} to {high:.1%} -> {verdict}")

# 2. How many comparisons for a +/-5 point interval around 50%?
print("comparisons needed:", math.ceil(1.96 ** 2 * 0.25 / 0.05 ** 2))

# 3. Judge each pair in both orders; disagreement becomes a tie
first   = ["A", "A", "B", "A", "tie", "A"]     # candidate shown first
swapped = ["B", "A", "A", "B", "tie", "A"]     # candidate shown second ("A" now means the base model)
flip = {"A": "B", "B": "A", "tie": "tie"}
final = [f if f == flip[s] else "tie" for f, s in zip(first, swapped)]
print("final verdicts:", final, f"({sum(f != flip[s] for f, s in zip(first, swapped))} inconsistent)")

# 4. Regression gate: required gain on the task, small tolerated drops elsewhere
bench = {"task": (71, 87, -5), "general": (66, 61.2, 2), "math": (74, 63.5, 2), "safety": (98, 95, 1)}
for name, (base, cand, tol) in bench.items():
    delta = round(cand - base, 1)
    print(f"{name:<8} {base:>5} -> {cand:<5} {delta:+.1f}  {'pass' if delta >= -tol else 'FAIL'}")`,
  expectedOutput: `n= 50: win rate 63%, 95% interval 49.1% to 75.0% -> unclear
n=100: win rate 63%, 95% interval 53.2% to 71.8% -> better
n=500: win rate 63%, 95% interval 58.7% to 67.1% -> better
comparisons needed: 385
final verdicts: ['A', 'tie', 'B', 'A', 'tie', 'tie'] (2 inconsistent)
task        71 -> 87    +16.0  pass
general     66 -> 61.2  -4.8  FAIL
math        74 -> 63.5  -10.5  FAIL
safety      98 -> 95    -3.0  FAIL`,
  annotations: [
    {
      id: 'wilson',
      range: { line: 5 },
      kind: 'math',
      title: 'Wilson interval',
      what: 'A 95% interval for a proportion that stays sensible for small samples and rates near 0 or 1.',
      why: 'The simple p ± 1.96·√(p(1−p)/n) can spill below 0 or above 1 and is too narrow for small n. Wilson pulls the centre slightly toward 50%.',
    },
    {
      id: 'ties',
      range: { line: 12 },
      kind: 'math',
      title: 'Ties count as half',
      what: 'A tie adds half a win, the convention of most pairwise leaderboards.',
      why: 'It keeps every comparison in n. Treating a half-win as a binomial success is an approximation, fine for a decision but worth knowing.',
    },
    {
      id: 'verdict',
      range: { line: 14 },
      kind: 'syntax',
      title: 'A verdict from the interval',
      what: 'Better only if the whole interval is above 50%, worse only if it is all below.',
      why: '63% from 50 comparisons is “unclear”: the interval still includes 50%. The same rate from 100 comparisons is a real win.',
    },
    {
      id: 'needed',
      range: { line: 18 },
      kind: 'math',
      title: 'Sample size for a margin',
      what: 'n = z² · p(1 − p) / margin², with p = 0.5 as the worst case.',
      why: 'Halving the margin needs four times the comparisons. Decide the size of difference you care about before you collect judgments.',
    },
    {
      id: 'swap',
      range: { line: 24 },
      kind: 'syntax',
      title: 'Order-swapped judging',
      what: 'Each pair is judged twice with the answers in opposite positions; only verdicts that agree count.',
      why: 'LLM judges tend to favour the answer shown first (or second). If the verdict follows the position, it is not about the content, so it becomes a tie.',
    },
    {
      id: 'gate',
      range: { line: 31 },
      kind: 'math',
      title: 'The regression gate',
      what: 'Each benchmark has a tolerance: the largest drop accepted. The target task has a negative tolerance, meaning a required gain.',
      why: 'A big task gain does not excuse a 10-point maths drop. The gate makes that trade-off a rule written in advance, not a judgment made after seeing the numbers.',
    },
  ],
};

export const regressionSh: CodeExample = {
  id: 'ft-regression-sh',
  language: 'bash',
  source: `# Not run here: lm-evaluation-harness, the same suite for the base model and the fine-tune.
lm_eval --model hf \\
  --model_args pretrained=meta-llama/Llama-3.1-8B-Instruct \\
  --tasks mmlu,gsm8k,ifeval \\
  --batch_size 8 --output_path results/base

lm_eval --model hf \\
  --model_args pretrained=meta-llama/Llama-3.1-8B-Instruct,peft=adapters/support \\
  --tasks mmlu,gsm8k,ifeval \\
  --batch_size 8 --output_path results/support-lora`,
  annotations: [
    {
      id: 'same',
      range: { line: 1 },
      kind: 'syntax',
      title: 'Same suite, both models',
      what: 'Run identical tasks, settings and prompts for the base model and the fine-tune.',
      why: 'A regression is a difference. Any change in prompts, few-shot examples or generation settings between the two runs contaminates that difference.',
    },
    {
      id: 'tasks',
      range: { line: 4 },
      kind: 'parameter',
      title: 'A regression suite',
      what: 'General knowledge (MMLU), maths word problems (GSM8K) and instruction following (IFEval).',
      why: 'These cover the skills fine-tunes most often damage. Add your own safety and format checks next to them.',
    },
    {
      id: 'peft',
      range: { line: 8 },
      kind: 'parameter',
      title: 'Evaluating an adapter',
      what: 'The harness loads the base model and applies the LoRA adapter on top.',
      why: 'No need to merge first: merging does not change the outputs.',
    },
  ],
};
