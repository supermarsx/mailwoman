// node scripts/perf/query-refresh.mjs (Node 24). Measures only snapshot assembly.
import assert from 'node:assert/strict';
import { captureQuery, queryAccumulator } from '../../apps/web/src/realtime/queryDelta.ts';

for (const count of [500, 5000, 20000]) {
  const pages = Array.from({ length: count / 50 }, (_, index) => {
    const position = index * 50;
    const ids = Array.from({ length: 50 }, (_, i) => String(position + i));
    return [
      { using: [], methodCalls: [
        ['Email/query', { accountId: 'test', position, limit: 50 }, 'q'],
        ['Email/get', { accountId: 'test' }, 'g'],
      ] },
      { methodResponses: [
        ['Email/query', { queryState: 'q1', canCalculateChanges: true, ids }, 'q'],
        ['Email/get', { state: 'e1', list: ids.map(id => ({ id })) }, 'g'],
      ] },
    ];
  });
  const run = (owned) => {
    const append = queryAccumulator();
    let result;
    for (const [request, response] of pages) {
      result = owned ? append(request, response) : captureQuery(request, response, result);
    }
    return result;
  };
  assert.deepEqual(run(true), run(false));
  const times = [[], []];
  for (let round = 0; round < 13; round++) {
    for (const variant of round % 2 ? [0, 1] : [1, 0]) {
      const start = performance.now();
      const result = run(variant);
      const elapsed = performance.now() - start;
      assert.equal(result.ids.length, count);
      if (round >= 2) times[variant].push(elapsed);
    }
  }
  const [immutableMs, refreshMs] = times.map(values => values.sort((a, b) => a - b)[5].toFixed(3));
  console.log({ count, immutableMs, refreshMs });
}
