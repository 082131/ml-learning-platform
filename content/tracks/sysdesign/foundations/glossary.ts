import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the sysdesign/foundations chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'ml-system-design',
    term: 'ML system design',
    short: 'Designing a whole machine learning product end to end: the problem framing, data and labels, features, model, serving, evaluation, monitoring and the trade-offs between them, rather than only the model.',
    introducedIn: 'sysdesign/foundations/design-round',
    aliases: ['ML design round', 'ML system design interview'],
  },
  {
    id: 'non-functional-requirement',
    term: 'Non-functional requirement',
    short: 'A requirement about how well the system must work rather than what it does: latency, throughput, cost, freshness, availability, privacy. In ML designs these usually decide the architecture.',
    introducedIn: 'sysdesign/foundations/design-round',
    aliases: ['NFR', 'quality attribute'],
  },
  {
    id: 'north-star-metric',
    term: 'North-star metric',
    short: 'The one business outcome a product is ultimately trying to move (long-term retention, revenue, fraud losses). Slow to measure, so teams optimize faster proxies that should move it.',
    introducedIn: 'sysdesign/foundations/goals-metrics',
    aliases: ['business metric', 'primary business goal'],
  },
  {
    id: 'proxy-metric',
    term: 'Proxy metric',
    short: 'A fast, measurable stand-in for the outcome you really care about, such as clicks for satisfaction. Useful because it is quick; dangerous because a model can push it up without moving the real goal.',
    introducedIn: 'sysdesign/foundations/goals-metrics',
    aliases: ['surrogate metric', 'proxy objective'],
  },
  {
    id: 'offline-metric',
    term: 'Offline metric',
    short: 'A model-quality number computed on held-out historical data before launch, such as AUC, log loss, recall@k or NDCG. It is cheap and repeatable but does not include how users react to the new model.',
    introducedIn: 'sysdesign/foundations/goals-metrics',
    aliases: ['offline evaluation'],
  },
  {
    id: 'online-metric',
    term: 'Online metric',
    short: 'A number measured on live traffic after launch, usually in an A/B test: click-through, conversions, fraud losses, retention. It is the real verdict, but slow and costly to collect.',
    introducedIn: 'sysdesign/foundations/goals-metrics',
    aliases: ['online evaluation', 'live metric'],
  },
  {
    id: 'qps',
    term: 'QPS (queries per second)',
    short: 'Requests the system must answer each second. Average QPS is requests per day ÷ 86,400; capacity is planned for peak QPS, the average times a peak factor.',
    introducedIn: 'sysdesign/foundations/back-of-envelope',
    aliases: ['requests per second', 'RPS'],
  },
  {
    id: 'peak-factor',
    term: 'Peak factor',
    short: 'How many times busier the busiest period is than the average (peak QPS ÷ average QPS). Daily cycles typically give 2 to 3; launches and events give more.',
    introducedIn: 'sysdesign/foundations/back-of-envelope',
    aliases: ['peak-to-average'],
  },
  {
    id: 'back-of-envelope-estimate',
    term: 'Back-of-the-envelope estimate',
    short: 'A quick calculation with round numbers that gets the order of magnitude right: QPS, machines, storage, cost. It shows which parts of a design are expensive before anything is built.',
    introducedIn: 'sysdesign/foundations/back-of-envelope',
    aliases: ['capacity estimate', 'napkin math'],
  },
] satisfies GlossaryTerm[];
