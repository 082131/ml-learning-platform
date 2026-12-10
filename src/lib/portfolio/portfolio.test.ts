import { describe, expect, it } from 'vitest';
import { emptyState } from '@/lib/progress/schema';
import { setProjectItem } from '@/lib/progress/actions';
import { portfolioKey, projectStatus, projectTracks } from './progress';
import { checkReadme, firstParagraph, parseReadme, wordCount } from './readme';
import { buildTree, flattenTree } from './tree';
import type { PortfolioProject } from './types';

describe('buildTree', () => {
  it('nests paths, puts folders first and sorts each level', () => {
    const tree = buildTree([
      { path: 'README.md', why: 'r' },
      { path: 'src/train.py', why: 't' },
      { path: 'src/api/app.py', why: 'a' },
      { path: 'data/', why: 'd' },
      { path: 'Makefile', why: 'm' },
    ]);
    expect(tree.map((n) => n.name)).toEqual(['data', 'src', 'Makefile', 'README.md']);
    const src = tree[1]!;
    expect(src.children?.map((n) => n.name)).toEqual(['api', 'train.py']);
    expect(src.children?.[0]?.children?.[0]).toEqual({ name: 'app.py', path: 'src/api/app.py', why: 'a' });
    expect(tree[0]).toEqual({ name: 'data', path: 'data', why: 'd', children: [] });
    expect(src.why).toBeUndefined();
  });

  it('rejects duplicates, absolute paths and a file that is also a folder', () => {
    expect(() =>
      buildTree([
        { path: 'a.py', why: '' },
        { path: 'a.py', why: '' },
      ]),
    ).toThrow(/Duplicate/);
    expect(() => buildTree([{ path: '/etc/x', why: '' }])).toThrow(/Invalid/);
    expect(() =>
      buildTree([
        { path: 'src/x.py', why: '' },
        { path: 'src', why: '' },
      ]),
    ).toThrow(/both/);
  });

  it('flattens depth first with depths', () => {
    const rows = flattenTree(
      buildTree([
        { path: 'a/b/c.txt', why: '' },
        { path: 'z.txt', why: '' },
      ]),
    );
    expect(rows.map((r) => `${r.depth}:${r.node.name}`)).toEqual(['0:a', '1:b', '2:c.txt', '0:z.txt']);
  });
});

const GOOD = `# Credit default risk scoring service

A scoring API that flags credit card clients likely to miss next month's payment. Logistic regression
with a cost-based threshold catches 0.62 of defaults at 0.45 precision, against 0.00 for the majority-class
baseline, served with FastAPI and monitored for drift.

## Results

| Model | Recall | Precision |
| --- | --- | --- |
| Majority class | 0.00 | n/a |
| Logistic regression | 0.62 ± 0.03 | 0.45 |

Intervals are 95% bootstrap intervals over the test set.

## Reproduce

\`\`\`bash
pip install -r requirements.txt
make train
\`\`\`

## Data

UCI Default of Credit Card Clients, CC BY 4.0. Download with \`make data\`.

## Limitations

Data from one bank in Taiwan in 2005.
`;

describe('parseReadme', () => {
  it('finds the title, the intro and each section, ignoring # lines inside code fences', () => {
    const r = parseReadme('# T\n\nintro\n\n## A\n```\n# not a heading\n```\n## B\nb');
    expect(r.title).toBe('T');
    expect(r.intro).toBe('intro');
    expect(r.sections.map((s) => s.heading)).toEqual(['A', 'B']);
    expect(r.sections[0]?.body).toContain('# not a heading');
  });

  it('first paragraph skips badges and images', () => {
    expect(firstParagraph('[![CI](x)](y)\n\n![img](z)\n\nThe real summary.\nSecond line.')).toBe(
      'The real summary. Second line.',
    );
    expect(wordCount("it's 0.62 recall, ok")).toBe(4);
  });
});

describe('checkReadme', () => {
  it('passes every check on a complete README', () => {
    const failed = checkReadme(GOOD).filter((c) => !c.passed);
    expect(failed.map((c) => c.id)).toEqual([]);
  });

  it('flags the missing parts of a thin README', () => {
    const result = checkReadme('# project\n\nmy ml project\n\n## Usage\nrun train.py');
    const failed = result.filter((c) => !c.passed).map((c) => c.id);
    expect(failed).toEqual([
      'title',
      'summary',
      'headline',
      'results',
      'baseline',
      'uncertainty',
      'reproduce',
      'versions',
      'data',
      'limits',
    ]);
  });

  it('needs a table inside the results section, and commands inside the reproduce section', () => {
    const noTable = GOOD.replace(/\| Model[\s\S]*?0\.45 \|\n/, 'We got 0.62.\n');
    expect(checkReadme(noTable).find((c) => c.id === 'results')?.passed).toBe(false);
    const noCommands = GOOD.replace(/```bash[\s\S]*?```/, 'Install and run it.');
    expect(checkReadme(noCommands).find((c) => c.id === 'reproduce')?.passed).toBe(false);
  });
});

const project: PortfolioProject = {
  id: 'demo',
  title: 'Demo',
  role: 'ML engineer',
  pitch: '',
  level: 'advanced',
  weeks: 4,
  stack: [],
  signal: '',
  beyond: { capstones: [], adds: '' },
  dataset: { name: '', url: '', license: '', note: '' },
  skills: [
    { lesson: 'ml/classical/metrics-error-analysis', uses: '' },
    { lesson: 'data/etl/etl-vs-elt', uses: '' },
    { lesson: 'ml/practice/model-testing', uses: '' },
  ],
  milestones: [1, 2, 3].map((n) => ({ title: `M${n}`, goal: '', steps: [], doneWhen: '', lessons: [] })),
};

describe('projectStatus', () => {
  it('counts ticked milestones and completed skill lessons, and finds the next milestone', () => {
    let st = emptyState();
    expect(projectStatus(st, project)).toEqual({
      milestonesDone: 0,
      milestonesTotal: 3,
      skillsDone: 0,
      skillsTotal: 3,
      nextMilestone: 0,
    });
    st = setProjectItem(st, portfolioKey('demo'), 0, true, 3);
    st = setProjectItem(st, portfolioKey('demo'), 2, true, 3);
    st = { ...st, completed: { 'data/etl/etl-vs-elt': '2026-12-09' } };
    expect(projectStatus(st, project)).toMatchObject({ milestonesDone: 2, skillsDone: 1, nextMilestone: 1 });
    st = setProjectItem(st, portfolioKey('demo'), 1, true, 3);
    expect(projectStatus(st, project).nextMilestone).toBeNull();
  });

  it('lists the tracks a project draws on, in first-mention order', () => {
    expect(projectTracks(project)).toEqual(['ml', 'data']);
  });
});
