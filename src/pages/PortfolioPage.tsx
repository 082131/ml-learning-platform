import { Link } from 'react-router';
import { projects } from '@/app/portfolio';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProjectCard } from '@/components/portfolio/ProjectCard';
import { ButtonLink } from '@/components/ui';
import s from '@/components/portfolio/Portfolio.module.css';

const PICK = [
  { want: 'ML engineer or MLOps roles', start: 'credit-risk-service' },
  { want: 'AI engineer or LLM application roles', start: 'docs-assistant-evals' },
  { want: 'Data engineer or analytics engineer roles', start: 'taxi-analytics-warehouse' },
  { want: 'LLM training, inference or platform roles', start: 'llm-cost-quality' },
];

export default function PortfolioPage() {
  const title = new Map(projects.map((p) => [p.id, p.title]));
  return (
    <>
      <PageHeader code="PF" label="Portfolio projects" title="Build projects employers can read">
        <p className={s.summary}>
          {projects.length} larger guided builds that you publish on your own GitHub. Each one joins skills
          from several tracks into one working system, and ends with a README and a results write-up that a
          hiring manager can judge in a few minutes.
        </p>
      </PageHeader>
      <div className={s.page}>
        <section className={s.intro} aria-labelledby="pf-why">
          <h2 id="pf-why" className={s.h2}>
            Why these are different from the track capstones
          </h2>
          <p>
            A track capstone checks that you learned that track. You follow a brief, the data is chosen for
            you, and the only reader is you. A portfolio project has a different reader: someone who has never
            met you and wants to know, quickly, whether you can do the job. That reader cannot see your
            effort, only what is in the repository.
          </p>
          <p>
            So these projects are built around evidence. Each one is a complete system with real public data,
            a baseline to beat, numbers with their uncertainty, tests, and a written account of what you
            decided and why. The capstones become ingredients: each project page names the capstones it builds
            on and what it adds beyond them.
          </p>
          <p>
            Start with the guide, because every project ends the same way: a repository someone can clone, run
            and believe. Then pick the project that matches the job you want next.
          </p>
          <div className={s.row}>
            <ButtonLink to="/portfolio/guide" variant="primary">
              Read the guide: present a project
            </ButtonLink>
          </div>
        </section>

        <section aria-labelledby="pf-pick">
          <h2 id="pf-pick" className={s.h2}>
            Which project first?
          </h2>
          <table className={s.pickTable}>
            <thead>
              <tr>
                <th scope="col">If you are aiming for</th>
                <th scope="col">Start with</th>
              </tr>
            </thead>
            <tbody>
              {PICK.map((p) => (
                <tr key={p.start}>
                  <td>{p.want}</td>
                  <td>
                    <Link to={`/portfolio/${p.start}`}>{title.get(p.start)}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={s.muted}>
            One finished, well-documented project is worth more than three half-built ones. Finish one before
            you start the next.
          </p>
        </section>

        <section aria-labelledby="pf-projects">
          <h2 id="pf-projects" className={s.h2}>
            The projects
          </h2>
          <ul className={s.cards}>
            {projects.map((p, i) => (
              <ProjectCard key={p.id} project={p} index={i} />
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
