import { it } from 'vitest';
import * as E from './experiments';
import { MOVIES, USERS, GENRES } from './data';
import { genreIdf } from './similarity';
it('s', () => {
  console.log('IDF', genreIdf().map((x, j) => GENRES[j] + ':' + x.toFixed(3)).join(' '));
  for (const st of [{ like1: 0, like2: 9, dislike: 4, weighting: 'idf' }, { like1: 0, like2: 9, dislike: 4, weighting: 'binary' }, { like1: 0, like2: 9, dislike: -1, weighting: 'idf' }, { like1: 6, like2: 5, dislike: -1, weighting: 'idf' }] as const) {
    const r = E.contentResult(st as any); console.log('CONTENT', JSON.stringify(st), 'prof', r.profile.map(x => x.toFixed(3)).join(','), r.ranked.map(i => MOVIES[i]!.title + ':' + r.scores[i]!.toFixed(3)).join(' | '));
  }
  const kd = E.knnExperiment('x');
  for (const st of [{ user: 0, movie: 2, mode: 'user', k: 3, centering: 'mean' }, { user: 0, movie: 2, mode: 'user', k: 3, centering: 'none' }, { user: 0, movie: 2, mode: 'item', k: 3, centering: 'mean' }, { user: 0, movie: 5, mode: 'user', k: 3, centering: 'mean' }, { user: 0, movie: 5, mode: 'user', k: 3, centering: 'none' }, { user: 0, movie: 5, mode: 'item', k: 3, centering: 'mean' }, { user: 5, movie: 0, mode: 'user', k: 3, centering: 'mean' }] as const) {
    const r = kd.compute(st as any); console.log('KNN', JSON.stringify(st), r.prediction?.toFixed(3), 'base', r.base.toFixed(3), r.candidates.map(c => (st.mode === 'user' ? USERS[c.index] : MOVIES[c.index]!.title) + ':' + c.sim.toFixed(3) + '/' + c.overlap + '/r' + c.rating + '/d' + c.deviation.toFixed(2)).join(' '));
  }
});
