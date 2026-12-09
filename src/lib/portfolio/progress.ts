import type { ProgressState } from '@/lib/progress/schema';
import type { PortfolioProject } from './types';

/**
 * Milestone ticks are stored in the existing `projects` map of the progress store, under
 * `portfolio/<id>`, so they are exported, imported and synced like every lesson checklist.
 */
export const portfolioKey = (id: string) => `portfolio/${id}`;

export interface ProjectStatus {
  milestonesDone: number;
  milestonesTotal: number;
  skillsDone: number;
  skillsTotal: number;
  /** The first milestone not yet ticked, or null when all are done. */
  nextMilestone: number | null;
}

export function projectStatus(state: ProgressState, project: PortfolioProject): ProjectStatus {
  const ticks = state.projects[portfolioKey(project.id)] ?? [];
  const total = project.milestones.length;
  const done = project.milestones.filter((_, i) => ticks[i]).length;
  const next = project.milestones.findIndex((_, i) => !ticks[i]);
  return {
    milestonesDone: done,
    milestonesTotal: total,
    skillsDone: project.skills.filter((s) => s.lesson in state.completed).length,
    skillsTotal: project.skills.length,
    nextMilestone: next === -1 ? null : next,
  };
}

/** Distinct track IDs a project draws on, in the order its skills first mention them. */
export function projectTracks(project: PortfolioProject): string[] {
  return [...new Set(project.skills.map((s) => s.lesson.split('/')[0] ?? s.lesson))];
}
