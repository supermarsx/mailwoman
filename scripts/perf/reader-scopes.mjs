// Node 24. Time the reader's nested scope keys only, excluding rendering,
// body extraction, sanitization and transport. One refresh per sample.
import assert from 'node:assert/strict';
import {createReaderTextRevision} from '../../apps/web/src/components/readerTextRevision.ts';

function scopes(compact) {
  const source = createReaderTextRevision(), render = createReaderTextRevision();
  return (html, fallback) => {
    const consent = JSON.stringify(['account', 1, 'message', ...(compact ? [source(html, null)] : [html, null]), 'ask', 'normal']);
    const original = JSON.stringify([1, consent, true, null, null, {}]);
    const scope = JSON.stringify([consent, false, false, false]);
    const presentation = JSON.stringify(['document', scope]);
    const body = JSON.stringify(['account', 'message', scope, {}, false, 'normal',
      ...(compact ? [render(null, null, fallback, '')] : [null, null, fallback, '']), false, false, '{}', false, false, [], {}, []]);
    return [consent, original, scope, presentation, body];
  };
}

for (const length of [65536, 524288, 1000000]) {
  const html = '<p class="message">Example</p>\n'.repeat(length).slice(0, length);
  const fallback = html.replaceAll('class', 'title');
  const arms = [scopes(false), scopes(true)];
  const timings = [[], []];
  const sizes = [];
  for (let n = 0; n < 21; n++) {
    for (const i of n % 2 ? [1, 0] : [0, 1]) {
      const start = performance.now();
      const keys = arms[i](html, fallback);
      const elapsed = performance.now() - start;
      if (n >= 4) timings[i].push(elapsed);
      sizes[i] = keys.reduce((sum, key) => sum + key.length, 0);
    }
  }
  for (const arm of arms) {
    const stable = arm(html, fallback);
    assert.deepEqual(stable, arm(html, fallback));
    assert.notEqual(stable[4], arm(html, 'changed')[4]);
    assert.notEqual(stable[0], arm(html.slice(0, -1) + '!', fallback)[0]);
  }
  console.log({length, medianMs: timings.map(t => t.sort((a,b) => a-b)[8]), keyCodeUnits: sizes});
}
