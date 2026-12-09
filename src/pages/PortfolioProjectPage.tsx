import { Link, useParams } from 'react-router';
import 'katex/dist/katex.min.css';
import { curriculum } from '@/app/content';
import { useProgress } from '@/app/progress';
import { GUIDE_ID, projectById } from '@/app/portfolio';
import { PortfolioBody } from '@/components/portfolio/PortfolioBody';
import { SkillMap } from '@/components/portfolio/SkillMap';
import { Badge, SectionLabel } from '@/components/ui';
import { projectStatus } from '@/lib/portfolio/progress';
import type { PortfolioProject } from '@/lib/portfolio/types';
import NotFound from './NotFound';
import s from '@/components/portfolio/Portfolio.module.css';

function Title({ children }: { children: string }) {
  return (
    <h1 className={s.title}>
      <span className={s.slash} aria-hidden="true">
        /
      </span>{' '}
      {children}
    </h1>
  );
}

function ProjectHeader({ project }: { project: PortfolioProject }) {
  const status = projectStatus(useProgress(), project);
  return (
    <header className={s.header}>
      <SectionLabel code="PF" label={`Portfolio project · ${project.role}`} />
      <Title>{project.title}</Title>
      <div className={s.badges}>
        <Badge>{project.level === 'advanced' ? 'Advanced' : 'Intermediate'}</Badge>
        <Badge>About {project.weeks} weeks part-time</Badge>
        <Badge tone={status.nextMilestone === null ? 'ok' : 'neutral'}>
          {status.milestonesDone} of {status.milestonesTotal} milestones
        </Badge>
      </div>
      <p className={s.lead}>{project.pitch}</p>
      <dl className={s.facts}>
        <dt>What it shows an employer</dt>
        <dd>{project.signal}</dd>
        <dt>Builds on</dt>
        <dd>
          {project.beyond.capstones.map((id, i) => (
            <span key={id}>
              {i > 0 && ', '}
              <Link to={`/learn/${id}`}>{curriculum.getLesson(id)?.meta.title ?? id}</Link>
            </span>
          ))}
          . {project.beyond.adds}
        </dd>
        <dt>Data</dt>
        <dd>
          <a href={project.dataset.url} target="_blank" rel="noreferrer">
            {project.dataset.name}
          </a>{' '}
          ({project.dataset.license}). {project.dataset.note}
        </dd>
        <dt>Stack</dt>
        <dd>{project.stack.join(' · ')}</dd>
      </dl>
      <details className={s.skillDetails}>
        <summary>Lessons this project draws on ({project.skills.length})</summary>
        <SkillMap skills={project.skills} />
      </details>
    </header>
  );
}

export default function PortfolioProjectPage() {
  const { id = '' } = useParams();
  const project = projectById.get(id);
  if (id !== GUIDE_ID && !project) return <NotFound />;
  return (
    <div className={s.article}>
      <p className={s.back}>
        <Link to="/portfolio">← All portfolio projects</Link>
      </p>
      {project ? (
        <ProjectHeader project={project} />
      ) : (
        <header className={s.header}>
          <SectionLabel code="PF" label="Portfolio guide" />
          <Title>Present a project so employers believe it</Title>
          <p className={s.lead}>
            What reviewers look for in a portfolio repository, how to structure it, and how to write the README and
            the results so that your numbers can be checked.
          </p>
        </header>
      )}
      <PortfolioBody key={id} id={id} />
      <p className={s.back}>
        <Link to="/portfolio">← All portfolio projects</Link>
      </p>
    </div>
  );
}
