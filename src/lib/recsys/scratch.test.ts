import { test } from 'vitest';
import { metricResult } from './experiments';
test('x', () => {
  const cases: [number[], number, number][] = [
    [[0,3,0,1,0,0,2,0,0,0],5,1],
    [[3,0,0,1,0,0,2,0,0,0],5,1],
    [[1,3,0,0,0,0,2,0,0,0],5,1],
    [[3,1,0,0,0,0,2,0,0,0],5,1],
    [[0,3,0,1,0,0,2,0,0,0],10,1],
    [[0,3,0,1,0,0,2,0,0,0],5,0],
    [[0,0,0,0,3,0,0,0,0,0],5,0],
    [[3,0,0,0,0,0,0,0,0,0],5,0],
  ];
  for (const [g,k,m] of cases) { const r = metricResult({grades:[g],k,missing:m}); console.log(JSON.stringify(g),k,m,Object.entries(r).map(([a,b])=>a+'='+(+b).toFixed(4)).join(' ')); }
});
