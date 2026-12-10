import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const flush = async () => { for (let i = 0; i < 15; i++) await new Promise(setImmediate); };
function harness() {
  const source = fs.readFileSync(new URL('../src/features/history/useSessionPage.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?\n/gm, '').replace('export function', 'function');
  const states = [], effects = [], requests = [];
  let stateIndex = 0, effectIndex = 0, queued = false, current;
  let props = ['https://test.invalid', 'account-one', 0];
  const schedule = () => {
    if (queued) return;
    queued = true; queueMicrotask(() => { queued = false; render(); });
  };
  const hook = new Function('useState', 'useEffect', 'createHistoryApi', `${source};return useSessionPage;`)(
    initial => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = initial;
      return [states[index], next => {
        const value = typeof next === 'function' ? next(states[index]) : next;
        if (!Object.is(states[index], value)) { states[index] = value; schedule(); }
      }];
    },
    (fn, deps) => {
      const index = effectIndex++, old = effects[index];
      if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) {
        old?.cleanup?.(); effects[index] = { deps }; effects[index].cleanup = fn();
      }
    },
    (url, token) => ({ loadSessionPage: (page, size) => new Promise((resolve, reject) => {
      requests.push({ url, token, page, size, resolve, reject });
    }) }),
  );
  function render() { stateIndex = 0; effectIndex = 0; current = hook(...props); }
  render();
  return {
    get current() { return current; }, requests,
    props(next) { props = next; render(); },
    resolve(index, total, id = String(index)) {
      const request = requests[index]; request.resolve({ items: [{ id }], total, page: request.page, page_size: request.size });
    },
    cleanup() { effects.forEach(effect => effect.cleanup?.()); },
  };
}

test('initial request is 10 items and changing page size resets to page one', async () => {
  const h = harness();
  assert.equal(h.requests[0].size, 10);
  h.resolve(0, 127); await flush();
  h.current.onPageChange(4); await flush();
  assert.equal(h.requests[1].page, 4);
  assert.deepEqual(h.current.sessions, []);
  h.resolve(1, 127); await flush();
  h.current.onPageSizeChange(50); await flush();
  assert.equal(h.current.page, 1);
  assert.equal(h.current.pageSize, 50);
  assert.equal(h.requests[2].page, 1);
  assert.equal(h.requests[2].size, 50);
  h.resolve(2, 127); await flush();
  assert.equal(h.current.total, 127);
  assert.equal(h.current.loading, false);
  h.cleanup();
});

test('out-of-order responses cannot overwrite the requested page', async () => {
  const h = harness();
  h.resolve(0, 127); await flush();
  h.current.onPageChange(2); await flush();
  h.current.onPageChange(3); await flush();
  h.resolve(2, 127, 'third-page'); await flush();
  h.resolve(1, 127, 'second-page'); await flush();
  assert.equal(h.current.page, 3);
  assert.equal(h.current.sessions[0].id, 'third-page');
  h.cleanup();
});

test('shrinking results clamp an invalid page and refetch the last valid page', async () => {
  const h = harness();
  h.resolve(0, 127); await flush();
  h.current.onPageChange(5); await flush();
  h.resolve(1, 15); await flush();
  assert.equal(h.current.page, 2);
  assert.equal(h.requests[2].page, 2);
  h.resolve(2, 15, 'last-page'); await flush();
  assert.equal(h.current.sessions[0].id, 'last-page');
  h.cleanup();
});

test('request failure can retry and switching accounts never shows old account results', async () => {
  const h = harness();
  h.requests[0].reject(Error('offline')); await flush();
  assert.equal(h.current.error, 'offline');
  h.current.retry(); await flush();
  h.resolve(1, 12, 'private-one'); await flush();
  h.props(['https://test.invalid', 'account-two', 0]);
  assert.equal(h.current.total, 0);
  assert.deepEqual(h.current.sessions, []);
  await flush();
  h.resolve(2, 1, 'private-two'); await flush();
  assert.equal(h.current.sessions[0].id, 'private-two');
  h.cleanup();
});
