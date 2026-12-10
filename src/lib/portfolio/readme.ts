/**
 * A heuristic README checker for portfolio projects. It looks for the parts a reviewer scans for in the
 * first minute (what it is, the headline result, how to reproduce it, its limits). It matches headings
 * and simple patterns, so it cannot judge whether the writing is good, only whether the parts exist.
 */

export interface ReadmeSection {
  heading: string;
  level: number;
  body: string;
}

export interface ReadmeCheck {
  id: string;
  label: string;
  passed: boolean;
  /** Why a reviewer cares about this part. */
  why: string;
  /** What to add when the check fails. */
  fix: string;
}

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const SUMMARY_MIN_WORDS = 15;
const SUMMARY_MAX_WORDS = 90;

/** Splits markdown into the text before the first heading and one entry per heading. Fenced code is kept as body text. */
export function parseReadme(text: string): {
  title: string | null;
  intro: string;
  sections: ReadmeSection[];
} {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let inFence = false;
  let title: string | null = null;
  let intro: string[] = [];
  const sections: ReadmeSection[] = [];
  let current: { heading: string; level: number; lines: string[] } | null = null;

  const close = () => {
    if (current)
      sections.push({
        heading: current.heading,
        level: current.level,
        body: current.lines.join('\n').trim(),
      });
  };

  for (const line of lines) {
    if (FENCE.test(line)) inFence = !inFence;
    const h = inFence ? null : HEADING.exec(line);
    const hashes = h?.[1] ?? '';
    const text = h?.[2] ?? '';
    if (h && hashes.length === 1 && title === null && sections.length === 0 && !current) {
      title = text;
      intro = [];
      continue;
    }
    if (h) {
      close();
      current = { heading: text, level: hashes.length, lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
    else intro.push(line);
  }
  close();
  return { title, intro: intro.join('\n').trim(), sections };
}

/** The first paragraph of prose: skips badge lines, images, HTML and code. */
export function firstParagraph(text: string): string {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim());
  for (const p of paras) {
    if (!p) continue;
    if (/^(!\[|\[!\[|<|```|~~~|\||>)/.test(p)) continue;
    return p.replace(/\s+/g, ' ');
  }
  return '';
}

export const wordCount = (text: string) => (text.match(/[A-Za-z0-9][\w'’.-]*/g) ?? []).length;

const findSection = (sections: ReadmeSection[], pattern: RegExp) =>
  sections.find((s) => pattern.test(s.heading));

const RESULTS = /result|evaluation|performance|benchmark|finding|metric/i;
const REPRODUCE = /reproduc|how to run|run it|usage|quick ?start|getting started|setup|install/i;
const DATA = /\bdata/i;
const LIMITS = /limitation|caveat|known issue|what.?s next|next step|future work|trade-?off/i;

export function checkReadme(text: string): ReadmeCheck[] {
  const { title, intro, sections } = parseReadme(text);
  const summary = firstParagraph(intro || sections[0]?.body || '');
  const words = wordCount(summary);
  const results = findSection(sections, RESULTS);
  const reproduce = findSection(sections, REPRODUCE);
  const data = findSection(sections, DATA);

  return [
    {
      id: 'title',
      label: 'A title that names the project',
      passed: title !== null && wordCount(title) >= 2,
      why: 'The title is the first thing in the GitHub preview and in search results. Two or more words can say what the project does.',
      fix: 'Start the file with one `# ` heading, such as `# Credit default risk scoring service`.',
    },
    {
      id: 'summary',
      label: `A one-paragraph summary right under the title (${SUMMARY_MIN_WORDS} to ${SUMMARY_MAX_WORDS} words)`,
      passed: words >= SUMMARY_MIN_WORDS && words <= SUMMARY_MAX_WORDS,
      why: 'A reviewer decides in about a minute whether to read on. The summary says what problem you solved, for whom, and how.',
      fix: 'Write one short paragraph before any other heading: the problem, what you built, and the headline result.',
    },
    {
      id: 'headline',
      label: 'The headline result is in the summary',
      passed: /\d/.test(summary),
      why: 'A number in the first paragraph ("recall 0.82 at precision 0.60, against 0.41 for the baseline") proves the project produced something measurable.',
      fix: 'Add your main metric and the baseline it beats to the summary paragraph.',
    },
    {
      id: 'results',
      label: 'A results section with a table',
      passed: results !== undefined && /^\s*\|?\s*:?-{3,}/m.test(results.body),
      why: 'A table lets the reader compare your model, the baseline and the variants side by side without hunting through prose.',
      fix: 'Add a `## Results` heading with a markdown table: one row per model or configuration, one column per metric.',
    },
    {
      id: 'baseline',
      label: 'A baseline to compare against',
      passed: /baseline|majority class|dummy|naive/i.test(text),
      why: 'A number only means something next to a simple reference. 0.90 accuracy is weak when always guessing the common class scores 0.88.',
      fix: 'Report a simple baseline (majority class, last value, keyword search) in the results table.',
    },
    {
      id: 'uncertainty',
      label: 'Numbers come with their uncertainty',
      passed: /±|\+\/-|interval|\bCI\b|confidence|standard deviation|\bstd\b|seeds?\b|bootstrap/i.test(text),
      why: 'A difference of 0.01 between two models can be noise. An interval or a spread over seeds shows whether it is real.',
      fix: 'Add a bootstrap interval or the spread over several seeds next to each headline metric.',
    },
    {
      id: 'reproduce',
      label: 'How to reproduce it, with commands',
      passed: reproduce !== undefined && /```|~~~/.test(reproduce.body),
      why: 'A reviewer who can run your project in five minutes trusts the numbers. Commands in a code block can be copied as they are.',
      fix: 'Add a `## Reproduce` section with a code block: create the environment, install, run, test.',
    },
    {
      id: 'versions',
      label: 'Pinned versions (a lock or requirements file)',
      passed:
        /requirements[\w.-]*\.txt|pyproject\.toml|uv\.lock|poetry\.lock|environment\.ya?ml|Python 3\.\d+/i.test(
          text,
        ),
      why: 'Libraries change behavior between versions. Naming the file that pins them lets someone get your exact numbers.',
      fix: 'Commit `requirements.txt` (from `pip freeze`) or a lock file and mention it in the reproduce section.',
    },
    {
      id: 'data',
      label: 'Where the data comes from, and its license',
      passed: data !== undefined && /licen[cs]e|CC[ -]BY|CC0|public domain|terms/i.test(data.body),
      why: 'Employers check that you can use data responsibly. Source and license also tell the reader whether they can rerun your work.',
      fix: 'Add a `## Data` section: source link, license, size, and how to download it (never commit large raw data).',
    },
    {
      id: 'limits',
      label: 'Limitations and next steps',
      passed: findSection(sections, LIMITS) !== undefined,
      why: 'Saying where the model fails shows judgment, which is what senior reviewers look for most. It also prevents misuse.',
      fix: 'Add a `## Limitations` section: where it breaks, what the data cannot tell you, what you would do next.',
    },
  ];
}
