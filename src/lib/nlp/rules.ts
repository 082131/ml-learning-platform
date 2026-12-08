// A hand-written sentiment rule: count positive and negative words, optionally flipping a word that follows a
// negation. It is the "before machine learning" baseline of the first NLP lesson, and it fails in instructive ways.

export const POSITIVE = ['good', 'great', 'love', 'excellent', 'fast', 'happy', 'perfect', 'works', 'recommend'];
export const NEGATIVE = ['bad', 'broken', 'slow', 'terrible', 'hate', 'refund', 'late', 'worst', 'disappointed'];
export const NEGATIONS = ['not', "n't", 'never', 'no'];

export interface Review {
  text: string;
  label: 'pos' | 'neg';
  /** Why a rule might struggle with it, shown in the table. */
  note: string;
}

export const REVIEWS: Review[] = [
  { text: 'Great blender, works perfectly', label: 'pos', note: 'plain' },
  { text: 'Terrible. Arrived broken', label: 'neg', note: 'plain' },
  { text: 'I love it, fast delivery', label: 'pos', note: 'plain' },
  { text: 'Slow and disappointed', label: 'neg', note: 'plain' },
  { text: 'Not bad at all', label: 'pos', note: 'negation' },
  { text: 'It is not good', label: 'neg', note: 'negation' },
  { text: "Doesn't work, want a refund", label: 'neg', note: "negation (n't)" },
  { text: 'Never had a problem, would recommend', label: 'pos', note: 'negation on a neutral word' },
  { text: 'Great, another broken charger', label: 'neg', note: 'sarcasm' },
  { text: 'Oh perfect, it died in a day', label: 'neg', note: 'sarcasm' },
  { text: 'Superb quality, flawless', label: 'pos', note: 'words not in the lists' },
  { text: 'Meh. It exists', label: 'neg', note: 'words not in the lists' },
];

/** Lower-case words, with "n't" split off ("doesn't" -> "does", "n't") the way the Penn Treebank tokenizer does. */
export function ruleTokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]+(?=n't)|n't|[a-z]+/g) ?? []).filter(Boolean);
}

export interface RuleResult {
  score: number;
  /** Words that changed the score, with their contribution. */
  hits: { word: string; value: number }[];
  label: 'pos' | 'neg';
}

/**
 * Score = (+1 per positive word) + (−1 per negative word). With `negation`, a sentiment word within the 2 words
 * after a negation word counts with the opposite sign. Score > 0 is positive; ties (0) are called negative.
 */
export function ruleSentiment(text: string, negation: boolean): RuleResult {
  const toks = ruleTokens(text);
  const hits: { word: string; value: number }[] = [];
  toks.forEach((t, i) => {
    let v = POSITIVE.includes(t) ? 1 : NEGATIVE.includes(t) ? -1 : 0;
    if (!v) return;
    const window = toks.slice(Math.max(0, i - 2), i);
    if (negation && window.some((w) => NEGATIONS.includes(w))) v = -v;
    hits.push({ word: t, value: v });
  });
  const score = hits.reduce((s, h) => s + h.value, 0);
  return { score, hits, label: score > 0 ? 'pos' : 'neg' };
}

export function evaluateRules(reviews: Review[], negation: boolean) {
  const rows = reviews.map((r) => ({ ...r, result: ruleSentiment(r.text, negation) }));
  const correct = rows.filter((r) => r.result.label === r.label).length;
  return { rows, correct, accuracy: correct / rows.length };
}
