import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'first-minutes',
    type: 'choice',
    prompt: 'The interviewer says: “Design a system that recommends videos on our home page.” You have 45 minutes. What is the most useful thing to do in the first five?',
    options: [
      { text: 'Ask about the goal, the users, the scale and the latency, and agree on what success means', correct: true, explain: 'Every later choice (labels, model, serving) depends on these answers. Interviewers score framing first because a wrong frame makes everything after it wrong.' },
      { text: 'Propose a transformer-based recommender, because it is the strongest model family', correct: false, explain: 'A model chosen before the goal and constraints are known may be too slow, too expensive or optimizing the wrong thing.' },
      { text: 'Draw the database schema for videos and users', correct: false, explain: 'Storage details matter later, if at all. They do not tell you what to predict or how to judge success.' },
    ],
  },
  {
    id: 'requirement-to-decision',
    type: 'choice',
    prompt: 'Two products use the same fraud model. One must answer at checkout within 100 ms; the other reviews yesterday’s transactions for a compliance report. Which design difference follows directly from that requirement?',
    options: [
      { text: 'Checkout needs online inference inside the request; the report can use a nightly batch job', correct: true, explain: 'The deadline decides the serving pattern. Batch is cheaper and simpler when nobody is waiting.' },
      { text: 'Checkout needs a deep network; the report can use logistic regression', correct: false, explain: 'Model family is not dictated by the deadline. A fast model can serve in 100 ms and a deep one can run in batch.' },
      { text: 'The report needs more training data than checkout', correct: false, explain: 'Both use the same model; the requirement changes how and when it runs, not how it was trained.' },
    ],
  },
  {
    id: 'retrieval-math',
    type: 'numeric',
    prompt: 'A ranking model takes 0.05 ms per item and the latency budget for ranking is 100 ms. What is the largest number of items it can score per request?',
    answer: 2000,
    tolerance: 0,
    hint: 'Budget ÷ cost per item.',
    explain: '100 ms ÷ 0.05 ms = 2,000 items. With a catalog of millions, a retrieval stage must narrow the items to about this many first.',
  },
  {
    id: 'ml-vs-model',
    type: 'choice',
    prompt: 'A team’s new model is 3 points better offline, but after launch nothing improves. Which part of the system is the most likely culprit that a “model-only” view would miss?',
    options: [
      { text: 'The features the model gets at serving time differ from the ones it was trained on (for example, stale or computed differently)', correct: true, explain: 'Training-serving differences are one of the most common reasons offline gains vanish. The model is only one box in the system.' },
      { text: 'The model has too few layers', correct: false, explain: 'Capacity would show up offline too. The offline gain was real; something between training and serving lost it.' },
      { text: 'The learning rate was too high', correct: false, explain: 'That would hurt the offline result as well, which was good here.' },
    ],
  },
  {
    id: 'order',
    type: 'order',
    prompt: 'Put the parts of a design discussion in the order that lets each step use the previous one.',
    items: ['Clarify the goal and requirements', 'Choose metrics', 'Find labels and data', 'Pick features and a model', 'Design serving', 'Plan evaluation, rollout and monitoring'],
    explain: 'Metrics come from the goal; labels must match the metric; features and model depend on the data; serving depends on the model’s cost and the latency requirement; rollout and monitoring check the whole chain.',
  },
  {
    id: 'fallback',
    type: 'choice',
    prompt: 'Why does almost every ML design need a fallback path (rules, a popularity list, keyword search)?',
    options: [
      { text: 'Feature services and model servers fail or get slow, and the product still has to answer something sensible', correct: true, explain: 'A recommendation page that errors, or a checkout that hangs, costs more than a slightly worse answer from a simple fallback.' },
      { text: 'Because ML models are usually worse than rules', correct: false, explain: 'The model is usually better; the fallback exists for when it is unavailable, not because it wins.' },
      { text: 'To provide training data for the next model', correct: false, explain: 'Fallback answers can be logged, but that is not why they exist.' },
    ],
  },
];

export const designExercise: Exercise = {
  id: 'sd-design-rules',
  prompt:
    'Write `serving(deadline_s)` returning "online" when the answer is needed within 0.1 s, "stream" within 600 s, otherwise "batch". Then write `candidates(items, ms_per_item, budget_ms)` returning "score the request" for at most 1 item, "score every item" when items × ms_per_item fits in the budget, and "retrieve, then rank" otherwise. Finally `max_items(ms_per_item, budget_ms)` returns how many items fit in the budget (an int, rounded down).',
  starter: `def serving(deadline_s):
    return "online"

def candidates(items, ms_per_item, budget_ms):
    return "score every item"

def max_items(ms_per_item, budget_ms):
    return 0`,
  hints: ['Compare the deadline with 0.1 and then with 600.', 'max_items is budget_ms // ms_per_item; use int(...) and a small epsilon or round to avoid float surprises such as 100 / 0.05.'],
  solution: `def serving(deadline_s):
    if deadline_s <= 0.1:
        return "online"
    if deadline_s <= 600:
        return "stream"
    return "batch"

def candidates(items, ms_per_item, budget_ms):
    if items <= 1:
        return "score the request"
    if items * ms_per_item <= budget_ms:
        return "score every item"
    return "retrieve, then rank"

def max_items(ms_per_item, budget_ms):
    return int(round(budget_ms / ms_per_item, 9))`,
  explanation:
    'Two questions settle the skeleton of most designs: when is the answer needed (serving pattern) and how many things must be scored per request (one stage or two). Both come from requirements, which is why requirements come first.',
  tests: `assert serving(0.05) == "online" and serving(0.1) == "online"
assert serving(30) == "stream" and serving(600) == "stream"
assert serving(86_400) == "batch"
assert candidates(1, 0.02, 100) == "score the request"
assert candidates(2_000, 0.05, 100) == "score every item"
assert candidates(1_000_000, 0.02, 100) == "retrieve, then rank"
assert max_items(0.05, 100) == 2000
assert max_items(0.02, 100) == 5000`,
};
