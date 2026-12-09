import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'retryable',
    type: 'choice',
    prompt: 'Which response should your code retry?',
    options: [
      {
        text: '429 Too Many Requests with Retry-After: 4',
        correct: true,
        explain: 'A rate limit is temporary. Wait the 4 seconds the server asked for, then try again.',
      },
      {
        text: '400 Bad Request: max_tokens must be a positive integer',
        correct: false,
        explain: 'The request itself is wrong. Every retry gets the same 400; fix the code instead.',
      },
      {
        text: '401 Unauthorized',
        correct: false,
        explain: 'The API key is missing or invalid. Retrying will not make it valid.',
      },
    ],
  },
  {
    id: 'backoff',
    type: 'numeric',
    prompt:
      'With exponential backoff, a base delay of 2 s and no jitter, how many seconds in total does a client wait across its first three retries?',
    answer: 14,
    tolerance: 0,
    hint: 'The waits are base · 2^0, base · 2^1 and base · 2^2.',
    explain: '2 + 4 + 8 = 14 seconds.',
  },
  {
    id: 'jitter',
    type: 'choice',
    prompt: 'Why add random jitter to retry waits?',
    options: [
      {
        text: 'So clients that failed at the same moment spread their retries out instead of hitting the server together again',
        correct: true,
        explain:
          'Without jitter, a burst of failures turns into a burst of synchronized retries at 1 s, 2 s, 4 s …',
      },
      {
        text: 'To make each retry faster',
        correct: false,
        explain: 'Full jitter can shorten some waits, but the goal is spreading load, not speed.',
      },
      {
        text: 'Because servers reject requests sent at round-second times',
        correct: false,
        explain: 'They don’t. The problem is many clients retrying at the same time.',
      },
    ],
  },
  {
    id: 'usage-cost',
    type: 'numeric',
    prompt:
      'A response reports 2,000 input tokens and 500 output tokens. At $3 per million input tokens and $15 per million output tokens, what did it cost in dollars?',
    answer: 0.0135,
    tolerance: 0.00001,
    hint: 'Input: 2000 · 3 / 1,000,000. Output: 500 · 15 / 1,000,000.',
    explain: '0.006 + 0.0075 = $0.0135.',
  },
  {
    id: 'local-vs-hosted',
    type: 'choice',
    prompt: 'What do you take on when you run a pretrained model yourself instead of calling a hosted API?',
    options: [
      {
        text: 'Servers, scaling, updates and monitoring, in exchange for control over the data and a fixed cost',
        correct: true,
        explain: 'The model is free to download, but running it reliably is your job.',
      },
      {
        text: 'Nothing: open models are free',
        correct: false,
        explain: 'The weights may be free; the GPUs, the engineering time and the on-call duty are not.',
      },
      {
        text: 'Per-token pricing',
        correct: false,
        explain: 'Self-hosting is a fixed cost per hour, not per token.',
      },
    ],
  },
  {
    id: 'stateless-tokens',
    type: 'numeric',
    prompt:
      'Every user message is 50 tokens and every answer 150 tokens, with no system prompt. How many input tokens does the 4th turn of a chat send?',
    answer: 650,
    tolerance: 0,
    hint: 'Turn 4 resends 3 earlier user messages and 3 earlier answers, plus the new message.',
    explain: '4 × 50 + 3 × 150 = 200 + 450 = 650. The API keeps no memory, so history is re-sent and re-billed each turn.',
  },
  {
    id: 'max-tokens-json',
    type: 'choice',
    prompt:
      'Your code parses the model’s JSON answer and sometimes gets a parse error. The responses with errors all have stop reason "max_tokens". What is the fix?',
    options: [
      {
        text: 'The answers are cut off by the token cap; raise max_tokens (or ask for less) and check the stop reason before parsing',
        correct: true,
        explain: '"max_tokens" means the output stopped at your limit, so the JSON is incomplete. It is not a model mistake.',
      },
      {
        text: 'Retry the request with backoff',
        correct: false,
        explain: 'Nothing failed on the server. The same cap will cut the same long answer again.',
      },
      {
        text: 'Lower the temperature',
        correct: false,
        explain: 'Temperature does not change where the cap cuts the output.',
      },
    ],
  },
  {
    id: 'backoff-vs-jitter',
    type: 'choice',
    prompt:
      'A thousand clients all get a 503 at the same moment. Which part of the retry policy keeps them from hitting the server as one wave again?',
    options: [
      {
        text: 'Jitter: a random extra wait spreads the clients’ retries apart',
        correct: true,
        explain: 'Backoff alone makes everyone wait the same 1, 2, 4 seconds, so they still retry together.',
      },
      {
        text: 'Exponential backoff: each client waits longer every time',
        correct: false,
        explain: 'Backoff spaces one client’s retries over time, but identical clients still retry at identical moments.',
      },
      {
        text: 'The retry limit',
        correct: false,
        explain: 'The limit stops retrying eventually; it does not spread the retries out.',
      },
    ],
  },
];

export const backoffExercise: Exercise = {
  id: 'backoff-schedule',
  prompt:
    'Write `waits(base, retries, cap)` returning the list of exponential backoff waits (no jitter), each capped at `cap`.',
  starter: `def waits(base, retries, cap):
    pass`,
  hints: ['The wait before retry i (from 0) is base * 2 ** i.', 'Use min(cap, ...) to cap each one.'],
  solution: `def waits(base, retries, cap):
    return [min(cap, base * 2 ** i) for i in range(retries)]`,
  explanation:
    'Doubling grows fast: with base 1, the tenth wait would be 512 seconds, which is why every real backoff has a cap and a maximum number of retries.',
  tests: `assert waits(1, 4, 30) == [1, 2, 4, 8], 'base 1: 1, 2, 4, 8'
assert waits(2, 3, 30) == [2, 4, 8], 'base 2: 2, 4, 8'
assert waits(4, 5, 30) == [4, 8, 16, 30, 30], 'each wait is capped at 30'
assert waits(1, 0, 30) == [], 'no retries, no waits'`,
};
