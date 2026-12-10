// Types for the portfolio projects section (#/portfolio). Content lives in content/portfolio/.

/** One step of a portfolio build. Each milestone ends in something you can show (a commit, a file, a number). */
export interface Milestone {
  title: string;
  /** What this milestone is for, in one or two sentences: the question it answers. */
  goal: string;
  /** The concrete steps, in order. Short sentences; `inline code` allowed. */
  steps: string[];
  /** How you know it is finished: a checkable outcome, not a feeling. */
  doneWhen: string;
  /** Lesson IDs to revisit if this milestone feels hard. */
  lessons: string[];
}

/** A lesson the project draws on, and what the project uses from it. */
export interface SkillLink {
  lesson: string;
  uses: string;
}

/** A file in a project's starter structure, and why it exists. */
export interface RepoFile {
  path: string;
  why: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  /** The job title this project speaks to, e.g. "ML engineer". */
  role: string;
  /** One sentence a recruiter reads first. */
  pitch: string;
  level: 'intermediate' | 'advanced';
  /** Honest part-time estimate, in weeks of roughly 6 to 8 hours. */
  weeks: number;
  /** The tools a reader of your README will see. */
  stack: string[];
  /** What an employer learns about you from this project. */
  signal: string;
  /** Which existing capstones it builds on, and what it adds beyond them. */
  beyond: { capstones: string[]; adds: string };
  dataset: { name: string; url: string; license: string; note: string };
  skills: SkillLink[];
  milestones: Milestone[];
}
