import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'llmcq-balanced',
    type: 'choice',
    prompt:
      'The BANKING77 test set has exactly 40 messages per intent. You report accuracy and macro-averaged recall. How do they compare?',
    options: [
      {
        text: 'They are equal: with the same number of examples per class, the average of per-class recall is the overall share correct',
        correct: true,
        explain:
          'Accuracy = (Σ correct per class) / 3,080 and each class has 40 rows, so it equals the mean of (correct / 40) over classes. Macro-F1 still differs, because it also includes precision. On an imbalanced production stream, the two would split apart.',
      },
      {
        text: 'Macro recall is always lower than accuracy',
        correct: false,
        explain:
          'That happens when the model does well on large classes and badly on small ones. Here no class is larger.',
      },
      {
        text: 'They cannot be compared',
        correct: false,
        explain: 'They are closely related; the balanced test set makes them identical.',
      },
    ],
  },
  {
    id: 'llmcq-throughput-cost',
    type: 'choice',
    prompt:
      'The 4-bit model (D) is 1.2 points less accurate than C but serves 2.5 times more requests per second on the same GPU. The workload allows 2 points of accuracy loss. What follows?',
    options: [
      {
        text: 'D costs about 40% of C per request and stays within the allowed loss, so it is the better choice for this workload unless latency or a key intent got much worse',
        correct: true,
        explain:
          'Cost per request is price ÷ throughput, so 2.5× throughput gives 1/2.5 = 0.4 of the cost. The decision rule written in milestone 1 decides it, and the per-intent check guards against a hidden regression.',
      },
      {
        text: 'C, because the most accurate model should always ship',
        correct: false,
        explain:
          'That ignores the workload you wrote down. Paying 2.5 times more for a gap inside your tolerance is a choice you would have to justify.',
      },
      {
        text: 'It cannot be decided without a bigger GPU',
        correct: false,
        explain: 'Both were measured on the same GPU, which is exactly what makes the comparison fair.',
      },
    ],
  },
  {
    id: 'llmcq-prompt-tokens',
    type: 'choice',
    prompt:
      'Approach B needs about 900 input tokens per message (the 77 labels plus examples), C needs about 40. Why does this matter beyond accuracy?',
    options: [
      {
        text: 'Every request has to process the long prompt, so B spends far more compute per message, which lowers throughput and raises cost even at equal accuracy',
        correct: true,
        explain:
          'Prefill work grows with prompt length. Fine-tuning moves the task description from every prompt into the weights, one reason fine-tuned small models can be cheaper to serve than prompted ones. Prefix caching can reduce, but not remove, the gap.',
      },
      {
        text: 'It does not matter, because only output tokens cost money',
        correct: false,
        explain:
          'Input tokens are processed by the GPU too; on self-hosted models they cost throughput, on APIs they cost money directly.',
      },
      {
        text: 'Long prompts always make the model more accurate',
        correct: false,
        explain: 'Longer context can help or hurt; it always costs compute.',
      },
    ],
  },
  {
    id: 'llmcq-cost-number',
    type: 'numeric',
    prompt:
      'A GPU costs $1.20 per hour and your load test sustains 30 requests per second within the latency target. What is the cost per 1,000 requests, in dollars? (Round to 4 decimals.)',
    answer: 0.0111,
    tolerance: 0.0002,
    hint: '30 requests per second is 108,000 per hour. Divide the price by that, then multiply by 1,000.',
    explain:
      '$1.20 / 108,000 × 1,000 ≈ $0.0111. Note that the throughput to use is the rate you can sustain within your latency target, not the maximum the server reaches when queues grow without limit.',
  },
  {
    id: 'llmcq-memo-order',
    type: 'order',
    prompt: 'Order the decision memo the way a lead engineer reads it.',
    items: [
      'The recommendation in one sentence, with its headline numbers',
      'The workload and success rule it was judged against',
      'The comparison table and the Pareto plot',
      'What would change the recommendation',
      'Risks and how you would monitor them after launch',
    ],
    explain:
      'Lead with the answer, then the yardstick, then the evidence. "What would change it" shows you understand the trade-off rather than just the winner, and the risks section shows you are thinking past the benchmark.',
  },
];

export const paretoExercise: Exercise = {
  id: 'llmcq-pareto',
  prompt:
    'Write `pareto_front(systems)`. `systems` is a list of `(name, accuracy, cost)`. A system is dominated if another one has accuracy ≥ and cost ≤ with at least one strictly better. Return the names of the systems that are not dominated, sorted by cost (cheapest first).',
  starter: `def pareto_front(systems):
    front = []
    # for each system, check whether any OTHER system dominates it
    # dominated: other_acc >= acc and other_cost <= cost and (other_acc > acc or other_cost < cost)
    return [name for name, _, _ in systems]
`,
  hints: [
    'Write a helper `dominates(a, b)` that returns True when system a dominates system b.',
    'Keep a system if `not any(dominates(o, s) for o in systems if o is not s)`, then sort the kept ones by cost.',
  ],
  solution: `def pareto_front(systems):
    def dominates(a, b):
        return a[1] >= b[1] and a[2] <= b[2] and (a[1] > b[1] or a[2] < b[2])

    front = [s for s in systems if not any(dominates(o, s) for o in systems if o is not s)]
    return [name for name, _, _ in sorted(front, key=lambda s: s[2])]
`,
  explanation:
    'The frontier is the menu of sensible choices: for each one, nothing else is both better and cheaper. Systems off the frontier can be dropped from the decision. Which point on the frontier to ship depends on the workload you wrote down, which is why the memo starts there.',
  tests: `systems = [
    ("A tfidf", 0.88, 0.001),
    ("B prompt", 0.80, 0.090),
    ("C lora", 0.93, 0.030),
    ("D lora-4bit", 0.92, 0.012),
]
assert pareto_front(systems) == ["A tfidf", "D lora-4bit", "C lora"], pareto_front(systems)
assert pareto_front([("x", 0.9, 1.0), ("y", 0.9, 1.0)]) == ["x", "y"], "equal systems do not dominate each other"
assert pareto_front([("cheap", 0.5, 1.0), ("better", 0.6, 1.0)]) == ["better"]
print("ok")
`,
};
