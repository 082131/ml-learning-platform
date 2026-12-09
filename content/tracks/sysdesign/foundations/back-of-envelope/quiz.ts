import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'qps',
    type: 'numeric',
    prompt: 'A search service gets 50 million queries a day. Using the rounding trick (a day ≈ 100,000 seconds), roughly what is the average QPS?',
    answer: 500,
    tolerance: 0,
    hint: '50,000,000 ÷ 100,000.',
    explain: '50 million ÷ 100,000 = 500 QPS (the exact value, ÷ 86,400, is 579). The rounding is good enough to make decisions, and easy to do aloud.',
  },
  {
    id: 'little',
    type: 'numeric',
    prompt: 'One replica of a ranking service handles 8 requests at the same time, and each takes 40 ms. How many requests per second can it serve?',
    answer: 200,
    tolerance: 0,
    hint: 'Little’s law: throughput = in flight ÷ time per request.',
    explain: '8 ÷ 0.04 s = 200 requests per second. Halving latency or doubling concurrency would each double it.',
  },
  {
    id: 'peak',
    type: 'choice',
    prompt: 'Average traffic is 2,000 QPS, peak traffic is 6,000 QPS, and each replica can serve 200 QPS. Why is “10 replicas” the wrong answer?',
    options: [
      { text: 'It is sized for the average; at peak you need at least 30, and more for headroom, or requests queue and time out every evening', correct: true, explain: '6,000 ÷ 200 = 30 at 100% utilization; at a 60% target, 50. Capacity follows the peak.' },
      { text: 'Replicas must always be a power of two', correct: false, explain: 'There is no such rule; any count works.' },
      { text: 'It is too many: autoscaling means you only need one replica', correct: false, explain: 'Autoscaling changes the count over the day; it still has to reach peak capacity.' },
    ],
  },
  {
    id: 'utilization',
    type: 'choice',
    prompt: 'Why plan replicas at about 60–70% utilization at peak rather than 100%?',
    options: [
      { text: 'Near 100%, small bursts and a failed replica make requests queue, and latency rises sharply; headroom absorbs both', correct: true, explain: 'Queueing delay grows steeply as utilization approaches 1. Spare capacity is what keeps tail latency flat.' },
      { text: 'Cloud providers do not allow servers to run at 100%', correct: false, explain: 'They do; the problem is latency, not permission.' },
      { text: 'Models give less accurate predictions on busy servers', correct: false, explain: 'Load changes speed, not the numbers a model computes.' },
    ],
  },
  {
    id: 'embedding-table',
    type: 'numeric',
    prompt: 'A catalog has 50 million items, each with a 128-dimensional float32 embedding (4 bytes per number). How many GB do the embeddings take? (Decimal GB.)',
    answer: 25.6,
    tolerance: 0.1,
    hint: '50,000,000 × 128 × 4 bytes.',
    explain: '50M × 128 × 4 = 25.6 billion bytes = 25.6 GB. It fits in the memory of one large machine, which decides whether an ANN index can sit on a single server.',
  },
  {
    id: 'decision',
    type: 'choice',
    prompt: 'You estimate that scoring every user’s feed nightly takes 10 million predictions, while computing feeds on request takes 2 million (only active users). Why is this estimate useful?',
    options: [
      { text: 'It shows batch precomputation would spend 80% of its work on users who never open the app, which is a real input to the batch-versus-online choice', correct: true, explain: 'Estimates earn their place when they change a decision. Lesson 6 weighs this waste against freshness and latency.' },
      { text: 'It proves online serving is always cheaper', correct: false, explain: 'Online predictions cost more each; the totals depend on prices and active share.' },
      { text: 'It is only useful for the cloud bill, not for the design', correct: false, explain: 'Cost, latency and freshness are design trade-offs; the estimate feeds all three.' },
    ],
  },
];

export const estimateExercise: Exercise = {
  id: 'sd-capacity',
  prompt:
    'Write `peak_qps(dau, per_user, peak_factor)` (requests per day ÷ 86,400 × peak factor), `replicas(peak, latency_s, in_flight, utilization)` (Little’s law per replica, divided into the peak at the target utilization, rounded up to a whole replica), and `embedding_gb(items, dims, bytes_per_value=4)` in decimal GB.',
  starter: `def peak_qps(dau, per_user, peak_factor):
    return dau * per_user

def replicas(peak, latency_s, in_flight, utilization):
    return 1

def embedding_gb(items, dims, bytes_per_value=4):
    return 0`,
  hints: ['One replica serves in_flight / latency_s requests per second.', 'import math; math.ceil(peak / (per_replica * utilization)). Watch float rounding: math.ceil(x - 1e-9).'],
  solution: `import math

def peak_qps(dau, per_user, peak_factor):
    return dau * per_user / 86_400 * peak_factor

def replicas(peak, latency_s, in_flight, utilization):
    per_replica = in_flight / latency_s
    return math.ceil(peak / (per_replica * utilization) - 1e-9)

def embedding_gb(items, dims, bytes_per_value=4):
    return items * dims * bytes_per_value / 1e9`,
  explanation:
    'Three formulas cover most capacity questions in a design round: QPS from users, replicas from QPS and latency, and memory from counts × bytes. Saying them out loud, with round numbers, is the skill.',
  tests: `assert round(peak_qps(10_000_000, 20, 3)) == 6944
assert replicas(6944.44, 0.020, 4, 0.6) == 58
assert replicas(6000, 0.040, 8, 1.0) == 30
assert replicas(100, 0.010, 1, 1.0) == 1
assert abs(embedding_gb(50_000_000, 128) - 25.6) < 1e-9
assert abs(embedding_gb(1_000_000, 768, 2) - 1.536) < 1e-9`,
};
