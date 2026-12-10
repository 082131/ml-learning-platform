// Code for "Simpson's paradox". The slotted program is linked to the explorer (src/lib/causal/adjustment.ts computes
// the same numbers). The runnable example uses the default counts; it was run with CPython 3.13 and its output copied.
import { lineOf, span } from '@/lib/foundations/annotate';
import { simpsonExperiment, type SimpsonState } from '@/lib/causal/adjustment';
import type { CodeExample } from '@/lib/types';

export const simpson = simpsonExperiment('causal-simpson');

const STD = `easy_to_bot = {{routing}} / 100           # share of easy tickets the chatbot gets
bot_rate = {"easy": 95 + ({{effectEasy}}), "hard": 50 + ({{effectHard}})}
human_rate = {"easy": 95, "hard": 50}
tickets = {"easy": 1000, "hard": 1000}
bot_n = {"easy": tickets["easy"] * easy_to_bot, "hard": tickets["hard"] * (1 - easy_to_bot)}
human_n = {t: tickets[t] - bot_n[t] for t in tickets}

crude = (sum(bot_n[t] * bot_rate[t] for t in tickets) / sum(bot_n.values())
         - sum(human_n[t] * human_rate[t] for t in tickets) / sum(human_n.values()))
weights = {{weights}}                        # the standard population's ticket mix
adjusted = sum(weights[t] * (bot_rate[t] - human_rate[t]) for t in tickets)
print(f"crude {crude:+.1f} points, adjusted {adjusted:+.2f} points")`;

const st = (s: unknown) => s as SimpsonState;

export const stdCode: CodeExample = {
  id: 'causal-simpson-standardize',
  language: 'python',
  source: STD,
  slots: {
    routing: (s) => String(st(s).routing),
    effectEasy: (s) => String(st(s).effectEasy),
    effectHard: (s) => String(st(s).effectHard),
    weights: (s) => {
      const r = st(s).routing / 100;
      // Both types have 1,000 tickets, so the chatbot's easy share is r and the humans' is 1 − r.
      const easy = st(s).standard === 'bot' ? r : st(s).standard === 'human' ? 1 - r : 0.5;
      return `{"easy": ${easy.toFixed(2)}, "hard": ${(1 - easy).toFixed(2)}}`;
    },
  },
  annotations: [
    {
      id: 'crude',
      ...span(STD, lineOf(STD, 'crude = '), 'sum(bot_n[t] * bot_rate[t] for t in tickets) / sum(bot_n.values())'),
      kind: 'math',
      title: 'The chatbot’s overall rate',
      what: 'A weighted average of its easy and hard rates, weighted by how many of each it handled.',
      why: 'The chatbot’s weights lean towards easy tickets and the humans’ towards hard ones. The crude gap compares two different mixes.',
    },
    {
      id: 'weights',
      ...span(STD, lineOf(STD, 'weights = '), '{{weights}}'),
      kind: 'variable',
      title: 'One mix for both sides',
      what: 'The ticket mix of the population you want the answer for: all tickets, the chatbot’s or the humans’.',
      why: 'Using the same weights on both sides is what removes the confounding. Which weights to use is a question about the decision, not about the data.',
    },
    {
      id: 'adjusted',
      ...span(STD, lineOf(STD, 'adjusted = '), 'weights[t] * (bot_rate[t] - human_rate[t])'),
      kind: 'math',
      title: 'Standardized difference',
      what: 'Each type’s chatbot-minus-human gap, weighted by the standard mix.',
      why: 'Inside a ticket type difficulty is held fixed, so each gap is a fair comparison; the weights combine them into one answer for one population.',
    },
  ],
};

const RUN = `# (resolved, tickets) for each handler and ticket type
data = {
    ("bot", "easy"): (720, 800), ("bot", "hard"): (80, 200),
    ("human", "easy"): (190, 200), ("human", "hard"): (400, 800),
}
rate = {k: r / n for k, (r, n) in data.items()}

def overall(who):
    r = sum(data[(who, t)][0] for t in ("easy", "hard"))
    n = sum(data[(who, t)][1] for t in ("easy", "hard"))
    return r / n

print(f"crude: bot {overall('bot'):.1%}, humans {overall('human'):.1%}, gap {overall('bot') - overall('human'):+.1%}")
diff = {t: rate[("bot", t)] - rate[("human", t)] for t in ("easy", "hard")}
print(f"within type: easy {diff['easy']:+.1%}, hard {diff['hard']:+.1%}")

def standardized(weights):          # share of each ticket type in the target population
    return sum(weights[t] * diff[t] for t in diff)

mix = lambda who: {t: data[(who, t)][1] / sum(data[(who, u)][1] for u in diff) for t in diff}
everyone = {t: (data[("bot", t)][1] + data[("human", t)][1]) / 2000 for t in diff}
print(f"ATE (all tickets):        {standardized(everyone):+.1%}")
print(f"ATT (chatbot's tickets):  {standardized(mix('bot')):+.1%}")
print(f"ATC (humans' tickets):    {standardized(mix('human')):+.1%}")`;

export const stdRunner: CodeExample = {
  id: 'causal-simpson-run',
  language: 'python',
  run: 'pyodide',
  source: RUN,
  annotations: [
    {
      id: 'mix',
      ...span(RUN, lineOf(RUN, 'mix = lambda'), "data[(who, t)][1] / sum(data[(who, u)][1] for u in diff)"),
      kind: 'function',
      title: 'A group’s own mix',
      what: 'The share of easy and hard tickets that one handler actually received.',
      why: 'Standardizing to the chatbot’s mix answers "how would humans have done on the chatbot’s tickets?", the ATT.',
    },
    {
      id: 'fmt',
      ...span(RUN, lineOf(RUN, 'print(f"crude'), ':+.1%'),
      kind: 'syntax',
      title: 'Percent format of a difference',
      what: 'Multiplies by 100 and adds a % sign: 0.21 prints as +21.0%.',
      why: 'For a difference of two rates that "+21.0%" means 21 percentage points, not a 21% relative change.',
    },
  ],
  expectedOutput: `crude: bot 80.0%, humans 59.0%, gap +21.0%
within type: easy -5.0%, hard -10.0%
ATE (all tickets):        -7.5%
ATT (chatbot's tickets):  -6.0%
ATC (humans' tickets):    -9.0%`,
};
