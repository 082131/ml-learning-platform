import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'which-is-ml',
    type: 'choice',
    prompt: 'Which of these programs is machine learning?',
    options: [
      {
        text: 'A filter whose word scores were computed from 10,000 emails that people had labeled',
        correct: true,
        explain: 'The behavior (the scores) came from labeled examples, not from a person writing the rule.',
      },
      {
        text: 'A filter that blocks every email containing "lottery", from a list an engineer wrote',
        correct: false,
        explain:
          'That is a hand-written rule. It is still AI in the broad sense, but nothing was learned from data.',
      },
      {
        text: 'A calculator that adds up a shopping bill',
        correct: false,
        explain: 'It follows fixed arithmetic. There is no data to learn from and nothing to adjust.',
      },
    ],
  },
  {
    id: 'score',
    type: 'numeric',
    prompt:
      'With the learned scores free = 3, claim = 3, your = 0 and now = 3 (and unknown words scoring 0), what is the score of "claim your free gift now"?',
    answer: 9,
    tolerance: 0,
    hint: 'Add the score of each word. "gift" never appeared in training, so it adds 0.',
    explain: 'claim 3 + your 0 + free 3 + gift 0 + now 3 = 9, which is above the threshold 1: spam.',
  },
  {
    id: 'new-data',
    type: 'choice',
    prompt:
      'The learned filter gets all 10 training emails right but only 4 of the 6 new ones. What does that tell you?',
    options: [
      {
        text: 'Doing well on the training examples does not guarantee doing well on new ones',
        correct: true,
        explain:
          'The new spam uses words such as "winner" and "flights" that the filter never saw. How a model does on new data is what matters, so it is always measured on examples kept out of training.',
      },
      {
        text: 'The program has a bug, because a learned model should be perfect',
        correct: false,
        explain:
          'No model is perfect on new data. With only 10 examples, many spam words were simply never seen.',
      },
      {
        text: 'Hand-written rules are always better',
        correct: false,
        explain:
          'With the keywords "free" and "prize", the rule also gets 4 of 6 new emails right, and it calls the lunch invitation spam. Neither is always better; learned models win when there is plenty of data.',
      },
    ],
  },
  {
    id: 'deep',
    type: 'choice',
    prompt: 'How do AI, machine learning and deep learning relate?',
    options: [
      {
        text: 'Deep learning is part of machine learning, which is part of AI',
        correct: true,
        explain: 'Each is a narrower kind of the one before: AI ⊃ ML ⊃ deep learning.',
      },
      {
        text: 'They are three names for the same thing',
        correct: false,
        explain:
          'A hand-written spam rule is AI but not ML, and the word-score filter is ML but not deep learning.',
      },
      {
        text: 'Machine learning is part of deep learning',
        correct: false,
        explain:
          'It is the other way round: deep learning is machine learning with many-layered neural networks.',
      },
    ],
  },
  {
    id: 'parts',
    type: 'order',
    prompt: 'Put the steps of building the learned spam filter in order.',
    items: [
      'Collect emails and label each one spam or ham',
      'Turn each email into features (its words)',
      'Train: compute a score for every word from the labeled emails',
      'Use the model on a new email: add up its word scores and compare with the threshold',
    ],
    explain:
      'Data first, then features, then training, then inference on new inputs. The same four steps appear in every ML project.',
  },
  {
    id: 'one-more-ham',
    type: 'choice',
    prompt:
      'You add one more training email, "free coffee in the kitchen" labeled ham, and retrain. What happens to the score of "free", and why does that matter?',
    options: [
      {
        text: 'It drops from 3 to 2, so emails containing "free" become a little less likely to be called spam.',
        correct: true,
        explain:
          'Each ham email containing a word gives it −1. The model’s numbers come from the data, so new labeled examples change what it believes, without anyone editing a rule.',
      },
      {
        text: 'It stays at 3, because "free" is a known spam word.',
        correct: false,
        explain: 'Nothing is "known" to the model except through counts. Every labeled example moves the scores.',
      },
      {
        text: 'It becomes 0, because the word now appears in ham.',
        correct: false,
        explain: 'One ham email subtracts 1. "free" still appears in 4 spam and now 2 ham emails: 4 − 2 = 2.',
      },
    ],
  },
  {
    id: 'train-vs-new-accuracy',
    type: 'choice',
    prompt:
      'A filter gets 10 of 10 training emails right and 4 of 6 new emails right. Which number tells you how it will do next week?',
    options: [
      {
        text: '4 of 6, because next week’s emails are new to the model, just like the held-out ones.',
        correct: true,
        explain:
          'The training score measures how well the model fits what it was built from. The held-out score imitates the real situation: emails it has never seen.',
      },
      {
        text: '10 of 10, because it is based on more emails.',
        correct: false,
        explain: 'More emails does not help if the model has already seen them. It is like grading a student on the exact paper they studied.',
      },
      {
        text: 'The average of the two, 14 of 16.',
        correct: false,
        explain: 'Mixing in the training score inflates the estimate with emails the model memorized.',
      },
    ],
  },
  {
    id: 'model-vs-procedure',
    type: 'choice',
    prompt:
      'Two teams use exactly the same training code on two different email collections. Which statement is true?',
    options: [
      {
        text: 'They have the same training procedure but end up with different models (different word scores, maybe a different threshold).',
        correct: true,
        explain: 'The procedure is the recipe; the model is what the recipe produces from a particular dataset.',
      },
      {
        text: 'They have the same model, because the code is the same.',
        correct: false,
        explain: 'The model’s numbers come from the data. Different emails give different counts.',
      },
      {
        text: 'Neither has a model until they run inference.',
        correct: false,
        explain: 'Training produces the model. Inference is using it afterwards.',
      },
    ],
  },
];

export const scoresExercise: Exercise = {
  id: 'learn-scores',
  prompt:
    'Write `learn_scores(emails)`: for a list of (text, label) pairs, return a dict that gives each word +1 for every spam email it appears in and −1 for every ham email. Count a word once per email.',
  starter: `def learn_scores(emails):
    scores = {}
    # For each email, go through its distinct words and add +1 or -1.
    return scores`,
  hints: [
    'Loop with `for text, label in emails:`, and over the distinct words with `for word in set(text.split()):`.',
    'Pick the change with `1 if label == "spam" else -1`.',
    '`scores.get(word, 0)` returns 0 for a word you have not seen yet: `scores[word] = scores.get(word, 0) + change`.',
  ],
  solution: `def learn_scores(emails):
    scores = {}
    for text, label in emails:
        for word in set(text.split()):
            change = 1 if label == "spam" else -1
            scores[word] = scores.get(word, 0) + change
    return scores`,
  explanation:
    'Training here is counting: words that show up more in spam end up positive, words that show up more in normal email end up negative. The set makes a word count once per email, so one email that repeats a word cannot dominate.',
  tests: `s = learn_scores([("free money", "spam"), ("free lunch", "ham"), ("money money now", "spam")])
assert isinstance(s, dict), 'learn_scores should return a dict'
assert s.get("money") == 2, f'"money" is in 2 spam emails, so its score should be 2, got {s.get("money")}'
assert s.get("free") == 0, f'"free" is in 1 spam and 1 ham email, so its score should be 0, got {s.get("free")}'
assert s.get("lunch") == -1, f'"lunch" is only in 1 ham email, so its score should be -1, got {s.get("lunch")}'
assert s.get("now") == 1, f'"now" should be 1, got {s.get("now")}'
assert learn_scores([]) == {}, 'no emails should give an empty dict'`,
};
