// The Porter stemmer (M. F. Porter, "An algorithm for suffix stripping", 1980), the original algorithm.
// Checked word by word against NLTK 3.9's PorterStemmer(mode=ORIGINAL_ALGORITHM) in nlp.test.ts.
// It strips suffixes with rules of the form "(condition) S1 -> S2", where the condition is usually about the measure m:
// the number of vowel-consonant sequences in what is left of the word.

const isConsonant = (w: string, i: number): boolean => {
  const c = w[i]!;
  if ('aeiou'.includes(c)) return false;
  if (c === 'y') return i === 0 ? true : !isConsonant(w, i - 1);
  return true;
};

/** m in [C](VC)^m[V]: how many vowel-then-consonant runs the stem has. "tree" 0, "trouble" 1, "troubles" 2. */
export function measure(stem: string): number {
  let m = 0;
  let i = 0;
  const n = stem.length;
  while (i < n && isConsonant(stem, i)) i++;
  while (i < n) {
    while (i < n && !isConsonant(stem, i)) i++;
    if (i >= n) break;
    while (i < n && isConsonant(stem, i)) i++;
    m++;
  }
  return m;
}

const hasVowel = (stem: string) => [...stem].some((_, i) => !isConsonant(stem, i));
const endsDoubleConsonant = (w: string) =>
  w.length >= 2 && w[w.length - 1] === w[w.length - 2] && isConsonant(w, w.length - 1);
/** *o: the stem ends consonant-vowel-consonant, and the last consonant is not w, x or y ("hop", not "snow"). */
const endsCvc = (w: string) => {
  const n = w.length;
  if (n < 3) return false;
  return (
    isConsonant(w, n - 3) && !isConsonant(w, n - 2) && isConsonant(w, n - 1) && !'wxy'.includes(w[n - 1]!)
  );
};

type Rule = [suffix: string, replacement: string, condition?: (stem: string) => boolean];

/** Applies the first rule whose suffix matches; if its condition fails, the step stops (Porter's rule). */
function applyRules(w: string, rules: Rule[]): string {
  for (const [suffix, rep, cond] of rules) {
    if (w.endsWith(suffix)) {
      const stem = w.slice(0, w.length - suffix.length);
      return !cond || cond(stem) ? stem + rep : w;
    }
  }
  return w;
}

const m0 = (s: string) => measure(s) > 0;
const m1 = (s: string) => measure(s) > 1;

function step1a(w: string): string {
  return applyRules(w, [
    ['sses', 'ss'],
    ['ies', 'i'],
    ['ss', 'ss'],
    ['s', ''],
  ]);
}

function step1b(w: string): string {
  if (w.endsWith('eed')) {
    const stem = w.slice(0, -3);
    return m0(stem) ? stem + 'ee' : w;
  }
  for (const suffix of ['ed', 'ing']) {
    if (w.endsWith(suffix)) {
      const stem = w.slice(0, -suffix.length);
      if (!hasVowel(stem)) return w;
      if (stem.endsWith('at') || stem.endsWith('bl') || stem.endsWith('iz')) return stem + 'e';
      if (endsDoubleConsonant(stem) && !'lsz'.includes(stem[stem.length - 1]!)) return stem.slice(0, -1);
      if (measure(stem) === 1 && endsCvc(stem)) return stem + 'e';
      return stem;
    }
  }
  return w;
}

const step1c = (w: string) => (w.endsWith('y') && hasVowel(w.slice(0, -1)) ? w.slice(0, -1) + 'i' : w);

const STEP2: Rule[] = (
  [
    ['ational', 'ate'],
    ['tional', 'tion'],
    ['enci', 'ence'],
    ['anci', 'ance'],
    ['izer', 'ize'],
    ['abli', 'able'],
    ['alli', 'al'],
    ['entli', 'ent'],
    ['eli', 'e'],
    ['ousli', 'ous'],
    ['ization', 'ize'],
    ['ation', 'ate'],
    ['ator', 'ate'],
    ['alism', 'al'],
    ['iveness', 'ive'],
    ['fulness', 'ful'],
    ['ousness', 'ous'],
    ['aliti', 'al'],
    ['iviti', 'ive'],
    ['biliti', 'ble'],
  ] as [string, string][]
)
  // Porter's paper lists rules by the penultimate letter; the longest matching suffix is the one that applies.
  .sort((a, b) => b[0].length - a[0].length)
  .map(([s, r]) => [s, r, m0]);

const STEP3: Rule[] = (
  [
    ['icate', 'ic'],
    ['ative', ''],
    ['alize', 'al'],
    ['iciti', 'ic'],
    ['ical', 'ic'],
    ['ful', ''],
    ['ness', ''],
  ] as [string, string][]
)
  .sort((a, b) => b[0].length - a[0].length)
  .map(([s, r]) => [s, r, m0]);

const STEP4_SUFFIXES = [
  'al',
  'ance',
  'ence',
  'er',
  'ic',
  'able',
  'ible',
  'ant',
  'ement',
  'ment',
  'ent',
  'ion',
  'ou',
  'ism',
  'ate',
  'iti',
  'ous',
  'ive',
  'ize',
].sort((a, b) => b.length - a.length);

function step4(w: string): string {
  for (const suffix of STEP4_SUFFIXES) {
    if (w.endsWith(suffix)) {
      const stem = w.slice(0, -suffix.length);
      if (suffix === 'ion') return m1(stem) && /[st]$/.test(stem) ? stem : w;
      return m1(stem) ? stem : w;
    }
  }
  return w;
}

function step5(w: string): string {
  let out = w;
  if (out.endsWith('e')) {
    const stem = out.slice(0, -1);
    const m = measure(stem);
    if (m > 1 || (m === 1 && !endsCvc(stem))) out = stem;
  }
  if (measure(out) > 1 && endsDoubleConsonant(out) && out.endsWith('l')) out = out.slice(0, -1);
  return out;
}

/** Stems one lower-case word. Words of one or two letters are returned unchanged. */
export function porterStem(word: string): string {
  if (word.length <= 2) return word;
  let w = word;
  w = step1a(w);
  w = step1b(w);
  w = step1c(w);
  w = applyRules(w, STEP2);
  w = applyRules(w, STEP3);
  w = step4(w);
  w = step5(w);
  return w;
}
