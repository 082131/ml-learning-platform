// Code for "Capstone: review a system design". The checker is src/lib/sysdesign/capstone.ts (unit-tested; prices and
// throughputs are illustrative); check_plan.py runs under CPython 3.13 and Pyodide (checked by python-outputs.test.ts).
// The design document template is an illustration and is not run here.
import { capstoneExperiment } from '@/lib/sysdesign/experiments';
import type { CodeExample, ProjectBrief } from '@/lib/types';

export const capstoneLab = capstoneExperiment('sd-capstone');

export const checkDemo: CodeExample =
{
  id: "sd-capstone-demo",
  language: 'python',
  run: 'pyodide',
  source: `# Push notifications for a news app: check a plan's numbers against the brief.
USERS, INTERESTED = 30_000_000, 2_000_000     # all users; users whose interests match a story
STORIES_PER_DAY = 50
SCORED_PER_MINUTE = 1_000_000
PRICE_PER_1K = 0.01                           # $ per 1,000 users scored
BUDGET, DEADLINE = 2_000, 10                  # $ a day; minutes from story to phone
WAIT = {"daily": 720, "hourly": 30, "event": 0}   # average minutes until the next scoring run
DAYS = {"1h": 1 / 24, "7d": 7, "never": float("inf"), "weekly": 7, "daily": 1}

def check(serving, candidates, label_window, retrain):
    scored = USERS if candidates == "all" else INTERESTED
    cost = STORIES_PER_DAY * scored / 1000 * PRICE_PER_1K
    minutes = WAIT[serving] + scored / SCORED_PER_MINUTE + 1     # wait + score + send
    labels_ready = DAYS[label_window] <= DAYS[retrain]
    return (f"\${cost:>6,.0f}/day {'ok ' if cost <= BUDGET else 'OVER'}  "
            f"{minutes:4.0f} min {'ok  ' if minutes <= DEADLINE else 'LATE'}  "
            f"labels {'ready' if labels_ready else 'NOT READY'}")

print("starter: hourly, all users, 7d, never ", check("hourly", "all", "7d", "never"))
print("event-driven, all users              ", check("event", "all", "7d", "never"))
print("hourly, interested users only        ", check("hourly", "interested", "7d", "never"))
print("event + interested, 7d label, daily  ", check("event", "interested", "7d", "daily"))
print("event + interested, 1h label, daily  ", check("event", "interested", "1h", "daily"))`,
  expectedOutput: `starter: hourly, all users, 7d, never  $15,000/day OVER    61 min LATE  labels ready
event-driven, all users               $15,000/day OVER    31 min LATE  labels ready
hourly, interested users only         $ 1,000/day ok     33 min LATE  labels ready
event + interested, 7d label, daily   $ 1,000/day ok      3 min ok    labels NOT READY
event + interested, 1h label, daily   $ 1,000/day ok      3 min ok    labels ready`,
  annotations: [
    {
      id: "brief",
      range: { line: 2 },
      kind: 'parameter',
      title: "The brief as numbers",
      what: "30 million users, but only about 2 million care about any one story's topic.",
      why: "Every later check is arithmetic on these figures, so a design review starts by writing them down.",
    },
    {
      id: "wait",
      range: { line: 7 },
      kind: 'parameter',
      title: "Average wait for the next run",
      what: "A story that breaks at a random moment waits on average half the gap between batch runs: 30 minutes for hourly, 12 hours for daily, nothing for event-driven scoring.",
      why: "Batch versus online (lesson 6) is decided by this wait against the 10-minute deadline.",
    },
    {
      id: "cost",
      range: { line: 12 },
      kind: 'math',
      title: "Cost grows with users scored",
      what: "50 stories × users scored × $0.01 per 1,000.",
      why: "Scoring all 30 million users per story costs $15,000 a day; narrowing to interested users first (a retrieval stage, lesson 7) cuts it 15-fold.",
    },
    {
      id: "minutes",
      range: { line: 13 },
      kind: 'math',
      title: "Delivery time adds up stage by stage",
      what: "Wait for the run + scoring time (users ÷ 1M per minute) + 1 minute to send.",
      why: "Both fixes are needed: event-driven removes the wait, and fewer candidates cut scoring from 30 minutes to 2.",
    },
    {
      id: "labels",
      range: { line: 14 },
      kind: 'math',
      title: "Labels must be complete before training",
      what: "A push counts as “opened” only within its label window; retraining more often than the window means training on pushes still inside it.",
      why: "Lesson 4's maturity rule: with a 7-day window, daily retraining would mark yesterday's pushes as unopened.",
    },
  ],
}
;

export const designDoc: CodeExample = {
  id: 'sd-capstone-design-doc',
  language: 'markdown',
  source: `# Breaking-news push notifications: design
## 1. Goal and requirements
Goal: more readers who come back, without annoying them. Deadline 10 min, budget $2,000/day.
## 2. Metrics
North star: weekly active readers. Train on: opened within 1 h minus 20 x opt-out.
Guardrails: notification opt-out rate, uninstalls. Offline: AUC and calibration per topic.
## 3. Estimates
50 stories/day x 2M interested users = 100M scores/day = $1,000/day; 2 min to score.
## 4. Data and labels
Impressions log: user, story, send time, opened (1 h window), opted out (24 h).
## 5. Serving
Event-driven: story published -> interested users -> score -> cap at 3/day -> send.
## 6. Launch
Shadow scoring, then 1% canary; stop if opt-outs rise more than 10%.
## 7. Monitoring and retraining
Daily retrain on matured labels; alerts on send volume, open rate, opt-out rate.
## 8. Fallback and risks
Scoring down -> editors' rules-based breaking-news pushes. Risk: clickbait headlines.`,
  annotations: [
    {
      id: 'goal',
      range: { line: 2 },
      kind: 'function',
      title: 'Requirements first, in numbers',
      what: 'The business goal, then the hard limits: a deadline and a budget.',
      why: 'Every later section is checked against these; a reviewer reads them first.',
    },
    {
      id: 'metrics',
      range: { line: 5 },
      kind: 'math',
      title: 'An objective that prices the harm',
      what: 'Opens minus a heavy penalty for each opt-out, with guardrails beside it.',
      why: 'An opt-out removes a reader from every future push, so it must cost much more than one open earns.',
    },
    {
      id: 'estimate',
      range: { line: 8 },
      kind: 'math',
      title: 'The estimate that forces the design',
      what: 'Scores per day, dollars per day, minutes per story.',
      why: 'These two lines are why the design scores only interested users and runs on events.',
    },
    {
      id: 'fallback',
      range: { line: 17 },
      kind: 'parameter',
      title: 'Name the fallback and the main risk',
      what: 'What happens when scoring fails, and what could go wrong even when it works.',
      why: 'Interviewers and reviewers ask both; a design that answers them up front earns trust.',
    },
  ],
};

export const brief: ProjectBrief = {
  goal: 'Write and defend a complete ML system design for a product of your choice (not fraud, feed or search, which the lessons covered), as a design document of 3 to 5 pages plus a small working prototype of its riskiest part, reviewed against the same checks the lab uses.',
  dataset:
    'Pick a product with public or synthetic data you can use: for example a job recommendation email, a support-ticket router, an ETA prediction for deliveries, or a spam filter for comments. Synthetic data is fine if you state how it was generated; the design is what is graded.',
  milestones: [
    'Requirements: the business goal, the users, and the numbers (traffic, items per request, deadline, budget, label delay). Ask yourself the four questions from the design-round lesson and write the answers down.',
    'Metrics: a north star, the training objective, an offline metric that predicts it, and at least two guardrails. Explain where the proxy could disagree with the goal.',
    'Estimates: requests per second at peak, scores per day, cost per day and latency per stage, with the arithmetic shown.',
    'Data and features: where labels come from, their delay and maturity window, the feedback loop, and five features with how fresh each must be.',
    'Serving and model: batch, online or streaming, with the reason; one stage or a funnel, with the stage budgets; a baseline model and when you would upgrade it; the fallback.',
    'Launch and operations: shadow, canary and A/B test plan with guardrails; monitoring in layers; a retraining cadence from the square-root rule.',
    'Prototype: build the riskiest part in a notebook or script (for example the threshold choice, the label maturity analysis, or the retrieval recall at your K) and report its numbers in the document.',
    'Review: run the document past the checklist in this lesson, or ask someone to play the interviewer for 45 minutes, and record what changed.',
  ],
  rubric: [
    { criterion: 'Requirements drive decisions', detail: 'Every major decision (serving mode, funnel, cadence, fallback) names the requirement or number that forced it.' },
    { criterion: 'Metrics fit the goal', detail: 'The objective prices the main harm, the offline metric is justified, and guardrails cover the ways the proxy can be gamed.' },
    { criterion: 'Numbers check out', detail: 'Peak traffic, cost and latency estimates are shown with their arithmetic and fit the budget and deadline.' },
    { criterion: 'Labels handled honestly', detail: 'Label delay, maturity window, position or selection bias and the feedback loop are each addressed or explicitly ruled out.' },
    { criterion: 'Safe to run', detail: 'The launch plan, monitoring layers, retraining cadence and fallback are concrete enough that an on-call engineer could follow them.' },
  ],
  hints: [
    'Start from the lab’s eight checks: they are the questions a reviewer asks of any design, not only push notifications.',
    'Write the estimate section early. Numbers usually force the two biggest decisions: batch versus online and one stage versus a funnel.',
    'Keep the model section short. A baseline with good labels and features beats a fashionable architecture with no reasons.',
    'Practise out loud: the interview section of this site has ML system design questions with model answers and follow-ups.',
  ],
};
