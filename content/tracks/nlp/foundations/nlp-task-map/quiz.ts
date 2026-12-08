import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'family-routing',
    type: 'choice',
    prompt: 'A bank wants to mark which words in a complaint are account numbers, dates and amounts. Which task family is this?',
    options: [
      { text: 'Text classification, since a complaint has a category', correct: false, explain: 'Classification gives one label to the whole text. Here each word needs its own label, so the output is as long as the input.' },
      { text: 'Sequence labeling, one tag per word', correct: true, explain: 'Each token gets a tag (ACCOUNT, DATE, AMOUNT or nothing). That is the shape of sequence labeling, the same as named-entity recognition.' },
      { text: 'Sequence-to-sequence, since it rewrites the complaint', correct: false, explain: 'Nothing new is written. The words already exist; the task is to tag them.' },
      { text: 'Retrieval, since it looks numbers up in a database', correct: false, explain: 'Retrieval ranks stored documents for a query. Finding the numbers inside one text is a labeling job.' },
    ],
  },
  {
    id: 'family-metric',
    type: 'choice',
    prompt: 'A team reports “94% accuracy” for its summarization model. Why is that number suspicious?',
    options: [
      { text: 'Accuracy needs a fixed set of right answers, and a summary can be good in many different wordings', correct: true, explain: 'Accuracy counts exact matches against one correct label. Summaries are generated text, so two different summaries can both be excellent; the metric does not fit the family.' },
      { text: 'Accuracy is only valid when the dataset has exactly two classes', correct: false, explain: 'Accuracy works for any number of classes. The problem is that summarization has no fixed classes at all.' },
      { text: '94% is too low for any production NLP system to be useful', correct: false, explain: 'Whether a number is good depends on the task. The issue is that this metric does not measure summary quality in the first place.' },
    ],
  },
  {
    id: 'patch-cost',
    type: 'choice',
    prompt: 'The negation patch fixed “not bad” and “not good”. Which new sentence does the same patch get wrong?',
    options: [
      { text: '“Never had a problem, would recommend”', correct: false, explain: '“never” is 5 words before “recommend”, outside the 2-word window, and “problem” is not on a list, so this one stays right.' },
      { text: '“Not only good, but great”', correct: true, explain: '“not” sits within two words of “good”, so “good” flips to −1, while “great” stays +1: the score is 0, which the rule calls negative. The patch reads “not only” as a negation.' },
      { text: '“Terrible. Arrived broken”', correct: false, explain: 'There is no negation word, so the patch changes nothing and both negative words still count.' },
    ],
  },
  {
    id: 'learned-vs-rules',
    type: 'choice',
    prompt: 'What is the main thing a trained classifier changes compared with the word-list rule?',
    options: [
      { text: 'It no longer needs the text to be split into words first', correct: false, explain: 'A trained model still needs the first pipeline stages: text must become tokens and then numbers.' },
      { text: 'The weight of every word comes from labeled examples instead of a person’s guess', correct: true, explain: 'That is why “superb” stops being 0: if it appears in positive training reviews, the model gives it a positive weight. The bottleneck moves from writing rules to collecting examples.' },
      { text: 'It understands sarcasm, because it has seen many reviews', correct: false, explain: 'Simple learned models (lessons 4 and 5) still miss sarcasm; it depends on the situation, not on single words.' },
    ],
  },
  {
    id: 'pipeline-order',
    type: 'order',
    prompt: 'Put the stages of an NLP system in the order the data flows through them.',
    items: ['Split the text into tokens', 'Turn tokens into numbers (counts or embeddings)', 'Learn a model from labeled examples', 'Produce an output for new text', 'Evaluate the output with a metric that fits the task'],
    explain: 'Each stage depends on the previous one: no counting without tokens, no learning without numbers, no output without a model, and no evaluation without outputs.',
  },
];

export const negationExercise: Exercise = {
  id: 'nlp-negation-rule',
  prompt:
    'Write `rule_sentiment(text)`. Lowercase the text and split it into words with `re.findall(r"[a-z]+(?=n\'t)|n\'t|[a-z]+", text.lower())`. Each word in POSITIVE adds 1, each word in NEGATIVE subtracts 1, but if any of the two words before it is in NEGATIONS, its sign flips. Return "pos" when the total is above 0, otherwise "neg".',
  starter: `import re

POSITIVE = {"good", "great", "love", "excellent", "fast", "happy", "perfect", "works", "recommend"}
NEGATIVE = {"bad", "broken", "slow", "terrible", "hate", "refund", "late", "worst", "disappointed"}
NEGATIONS = {"not", "n't", "never", "no"}

def rule_sentiment(text):
    words = re.findall(r"[a-z]+(?=n't)|n't|[a-z]+", text.lower())
    score = 0
    # your code: add +1 / -1 per word, flipping after a negation
    return "pos" if score > 0 else "neg"`,
  hints: [
    'Loop with `for i, w in enumerate(words):` so you know the position of each word.',
    'The two words before position i are `words[max(0, i - 2):i]`. Check whether any of them is in NEGATIONS.',
    'Compute `value = 1`, `-1` or `0` first, then `if value and <negation found>: value = -value`.',
  ],
  solution: `import re

POSITIVE = {"good", "great", "love", "excellent", "fast", "happy", "perfect", "works", "recommend"}
NEGATIVE = {"bad", "broken", "slow", "terrible", "hate", "refund", "late", "worst", "disappointed"}
NEGATIONS = {"not", "n't", "never", "no"}

def rule_sentiment(text):
    words = re.findall(r"[a-z]+(?=n't)|n't|[a-z]+", text.lower())
    score = 0
    for i, w in enumerate(words):
        value = 1 if w in POSITIVE else -1 if w in NEGATIVE else 0
        if value and any(p in NEGATIONS for p in words[max(0, i - 2):i]):
            value = -value
        score += value
    return "pos" if score > 0 else "neg"`,
  explanation:
    'The window makes “not bad” positive and “not good” negative. Sarcasm (“Oh perfect, it died in a day”) and unknown words (“superb”) still fail, because the rule only sees words that are on its lists, one at a time.',
  tests: `assert rule_sentiment("Great blender, works perfectly") == "pos"
assert rule_sentiment("Not bad at all") == "pos"
assert rule_sentiment("It is not good") == "neg"
assert rule_sentiment("Doesn't work, want a refund") == "neg"
assert rule_sentiment("Never had a problem, would recommend") == "pos"
assert rule_sentiment("Superb quality, flawless") == "neg"  # unknown words score 0
assert rule_sentiment("Oh perfect, it died in a day") == "pos"  # sarcasm still fools it`,
};
