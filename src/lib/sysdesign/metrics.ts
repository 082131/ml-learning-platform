// The "proxy metric" lab: rank a fixed set of articles by a blend of predicted click and predicted satisfaction, show
// the top 5, and count clicks, satisfied clicks and unsatisfied clicks. Probabilities are illustrative.

export interface Article {
  id: string;
  title: string;
  /** Predicted probability that a user clicks it when shown. */
  pClick: number;
  /** Predicted probability that a click ends satisfied (read to the end, not bounced, not hidden). */
  pSat: number;
}

export const ARTICLES: Article[] = [
  { id: 'celebrity', title: 'Shocking celebrity secret', pClick: 0.3, pSat: 0.1 },
  { id: 'number7', title: 'You won’t believe number 7', pClick: 0.28, pSat: 0.15 },
  { id: 'diet', title: 'One weird diet trick', pClick: 0.26, pSat: 0.12 },
  { id: 'outrage', title: 'Outrage thread of the day', pClick: 0.25, pSat: 0.2 },
  { id: 'cats', title: 'Funny cat compilation', pClick: 0.22, pSat: 0.6 },
  { id: 'match', title: 'Last night’s match highlights', pClick: 0.2, pSat: 0.7 },
  { id: 'pasta', title: '15-minute pasta recipe', pClick: 0.18, pSat: 0.8 },
  { id: 'lisbon', title: 'Travel guide: Lisbon', pClick: 0.14, pSat: 0.75 },
  { id: 'headphones', title: 'Headphones review', pClick: 0.13, pSat: 0.65 },
  { id: 'gpus', title: 'Deep dive: how GPUs work', pClick: 0.12, pSat: 0.85 },
  { id: 'finance', title: 'Personal finance basics', pClick: 0.11, pSat: 0.8 },
  { id: 'roads', title: 'Local road closures', pClick: 0.1, pSat: 0.7 },
];

export interface SlateResult {
  ranked: (Article & { score: number })[];
  shown: (Article & { score: number })[];
  clicks: number;
  satisfied: number;
  unsatisfied: number;
  /** Shown articles whose clicks end satisfied less than 30% of the time. */
  clickbait: number;
}

/** score = (1 − w) · pClick + w · pClick · pSat. w = 0 ranks by clicks; w = 1 by satisfied clicks. */
export const blendScore = (a: Article, w: number) => (1 - w) * a.pClick + w * a.pClick * a.pSat;

export function rankSlate(w: number, slots = 5, articles: Article[] = ARTICLES): SlateResult {
  const ranked = articles
    .map((a) => ({ ...a, score: blendScore(a, w) }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const shown = ranked.slice(0, slots);
  const clicks = shown.reduce((t, a) => t + a.pClick, 0);
  const satisfied = shown.reduce((t, a) => t + a.pClick * a.pSat, 0);
  return { ranked, shown, clicks, satisfied, unsatisfied: clicks - satisfied, clickbait: shown.filter((a) => a.pSat < 0.3).length };
}
