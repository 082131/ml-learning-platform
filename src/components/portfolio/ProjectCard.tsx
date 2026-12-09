import { curriculum } from '@/app/content';
import { useProgress } from '@/app/progress';
import { Badge, ButtonLink } from '@/components/ui';
import { projectStatus, projectTracks } from '@/lib/portfolio/progress';
import type { PortfolioProject } from '@/lib/portfolio/types';
import s from './Portfolio.module.css';

/** One project on the portfolio page: who it is for, what it proves, the tracks it uses, and your progress. */
export function ProjectCard({ project, index }: { project: PortfolioProject; index: number }) {
  const status = projectStatus(useProgress(), project);
  const started = status.milestonesDone > 0;
  const tracks = projectTracks(project).map((t) => curriculum.getTrack(t)?.title ?? t);
  return (
    <li className={s.card} data-project={project.id}>
      <p className={s.tagRow}>
        <span className={s.tag}>P.{String(index + 1).padStart(2, '0')}</span>
        <span className={s.tag}>{project.role}</span>
      </p>
      <h3 className={s.cardTitle}>{project.title}</h3>
      <p className={s.muted}>{project.pitch}</p>
      <p className={s.meta}>
        {project.level === 'advanced' ? 'Advanced' : 'Intermediate'} · about {project.weeks} weeks part-time ·{' '}
        {project.milestones.length} milestones
      </p>
      <p className={s.meta}>Uses: {tracks.join(', ')}</p>
      <div className={s.row}>
        <ButtonLink to={`/portfolio/${project.id}`} variant={started ? 'primary' : 'secondary'}>
          {started ? 'Continue project' : 'Open project'}
        </ButtonLink>
        {started && (
          <Badge tone={status.nextMilestone === null ? 'ok' : 'accent'}>
            {status.milestonesDone} of {status.milestonesTotal} milestones
          </Badge>
        )}
      </div>
    </li>
  );
}
