import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-markov-ambiguous',
    type: 'choice',
    prompt: 'After “tortillas, tomatoes, cheese”, the Markov model suggests garlic first, but the whole-basket model suggests avocado. Why do they differ?',
    options: [
      { text: 'The Markov model only sees “cheese”, which ends both pasta and taco baskets (and pasta is more common); the basket model also hears from “tortillas”, which points to taco night', correct: true, explain: 'Shared items make the last item ambiguous. Earlier items carry the context that resolves it, which is why sequence models read more than one step back.' },
      { text: 'The Markov model has a bug', correct: false, explain: 'It does exactly its job: the most common follower of cheese, over all sessions, is garlic.' },
      { text: 'The basket model uses popularity instead of order', correct: false, explain: 'Popularity would ignore the basket entirely and suggest the same items for everyone.' },
    ],
  },
  {
    id: 'recsys-recency-weight',
    type: 'numeric',
    prompt: 'A history of 3 items gets weights decay^(steps back), normalized to sum to 1. With decay 0.5, what weight does the most recent item get?',
    answer: 0.571,
    tolerance: 0.002,
    hint: 'Raw weights, oldest first: 0.25, 0.5, 1. Divide by their sum.',
    explain: '1 / (0.25 + 0.5 + 1) = 1 / 1.75 = 0.571. The oldest item gets 0.143. Decay 0 gives the last item everything (the Markov model); decay 1 gives every item a third.',
  },
  {
    id: 'recsys-decay-best',
    type: 'choice',
    prompt: 'On the simulated grocery sessions, hit@1 rises from 0.585 at decay 0 to 0.673 at decay 0.5 and 0.699 at decay 1 (all history items equal). What does that tell you?',
    options: [
      { text: 'In this data the first item already fixes the recipe, so older items are as informative as recent ones. In data where intent drifts within a session, a lower decay would win; it is a setting to tune, not a law', correct: true, explain: 'The simulator picks one recipe per session and keeps it. Real sessions wander, and learned models such as SASRec learn how much to weight each position instead of using one fixed decay.' },
      { text: 'Recency never matters', correct: false, explain: 'It does not matter much here because of how these sessions were generated. That is a fact about this data.' },
      { text: 'The Markov model is always the worst choice', correct: false, explain: 'It is far better than popularity here (0.585 against 0.444) and is often a strong, cheap baseline.' },
    ],
  },
  {
    id: 'recsys-causal-mask',
    type: 'choice',
    prompt: 'When training SASRec, every position predicts the item at the next position. Why must position 3 be blocked from attending to positions 4 and later?',
    options: [
      { text: 'Position 4 holds the answer position 3 is trying to predict; without the causal mask the model learns to copy it and fails at serving time, when the future is not available', correct: true, explain: 'The same reason language models use a causal mask. BERT4Rec avoids this differently: it hides random items and predicts them from both sides.' },
      { text: 'To make training faster', correct: false, explain: 'The mask is about correctness: it stops the model from seeing the label.' },
      { text: 'Because attention can only look backwards', correct: false, explain: 'Attention can look anywhere; the mask is what restricts it.' },
    ],
  },
  {
    id: 'recsys-session-baselines',
    type: 'choice',
    prompt: 'Your team proposes a transformer for session recommendations. Ludewig and Jannach (2018) found that simple neighbourhood methods often matched or beat neural session models of the time. What should you do?',
    options: [
      { text: 'Build session kNN and a Markov model first, evaluate everything with the same split and full-catalog ranking, and adopt the transformer only if it wins clearly', correct: true, explain: 'Strong, cheap baselines are the only way to know what a complex model adds. Many reported gains shrank when baselines were tuned properly.' },
      { text: 'Skip baselines: transformers are always better on sequences', correct: false, explain: 'Not reliably for session recommendation, especially with short sessions and small data.' },
      { text: 'Use popularity as the only baseline', correct: false, explain: 'Popularity ignores the session, so beating it says little about whether the sequence model is good.' },
    ],
  },
];

export const markovExercise: Exercise = {
  id: 'recsys-markov-suggest',
  prompt:
    'Write `markov_suggest(sessions, basket, k)`. `sessions` is a list of past sessions (lists of item names in order). Count, for every pair of neighbouring items, how often b came right after a. Return the k items that most often came right after `basket[-1]`, excluding items already in `basket`; break ties alphabetically. If fewer than k items qualify, return those.',
  starter: `def markov_suggest(sessions, basket, k):
    return []`,
  hints: [
    'Build counts with a dict of dicts (or collections.Counter): for s in sessions, for a, b in zip(s, s[1:]): counts[a][b] += 1.',
    'Take counts.get(basket[-1], {}), drop items in basket, and sort by (-count, name).',
  ],
  solution: `from collections import Counter, defaultdict

def markov_suggest(sessions, basket, k):
    after = defaultdict(Counter)
    for s in sessions:
        for a, b in zip(s, s[1:]):
            after[a][b] += 1
    followers = [(item, n) for item, n in after.get(basket[-1], {}).items() if item not in basket]
    followers.sort(key=lambda pair: (-pair[1], pair[0]))
    return [item for item, _ in followers[:k]]`,
  explanation:
    'The whole model is one table of transition counts. It captures “what usually comes next”, and nothing about the rest of the basket, which is exactly the gap the basket and attention models fill.',
  tests: `S = [["pasta", "tomatoes", "cheese", "garlic"], ["tortillas", "tomatoes", "cheese", "avocado"], ["pasta", "cheese", "garlic"]]
assert markov_suggest(S, ["tomatoes", "cheese"], 2) == ["garlic", "avocado"]
assert markov_suggest(S, ["pasta"], 5) == ["cheese", "tomatoes"]
assert markov_suggest(S, ["garlic"], 3) == []
assert markov_suggest(S, ["cheese", "garlic", "pasta"], 1) == ["tomatoes"]`,
};
