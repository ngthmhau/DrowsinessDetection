import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSessionMetrics } from '../src/features/live/sessionMetrics.js';

const flush = async () => { for (let i = 0; i < 12; i++) await new Promise(setImmediate); };
function harness(api, platform = 'android') {
  const source = fs.readFileSync(new URL('../src/features/history/useMonitoringSession.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?\n/gm, '').replace('export function', 'function');
  const refs = [], effects = [], timers = new Set(), listeners = new Map();
  let refIndex = 0, effectIndex = 0, now = 0;
  const hook = new Function('useRef', 'useEffect', 'AppState', 'Platform', 'createHistoryApi',
    'createSessionMetrics', 'performance', 'setInterval', 'clearInterval', 'document', `${source}; return useMonitoringSession;`)(
    (value) => refs[refIndex++] ?? (refs[refIndex - 1] = { current: value }),
    (fn, deps) => {
      const index = effectIndex++, old = effects[index];
      if (!old || deps.some((v, i) => !Object.is(v, old.deps[i]))) {
        old?.cleanup?.(); effects[index] = { deps, cleanup: fn() };
      }
    },
    { addEventListener: (name, fn) => { listeners.set(name, fn); return { remove: () => listeners.delete(name) }; } },
    { OS: platform }, () => api, createSessionMetrics, { now: () => now },
    (fn) => { timers.add(fn); return fn; }, (fn) => timers.delete(fn),
    { addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: (name) => listeners.delete(name) },
  );
  const props = { running: true, monitoringMode: 'driving', apiUrl: 'https://test.invalid', token: 'test' };
  return {
    render(changes = {}) { Object.assign(props, changes); refIndex = 0; effectIndex = 0; return hook(props); },
    time(value) { now = value; },
    tick() { for (const fn of timers) fn(); },
    background() { listeners.get('change')?.('background'); },
    visibility() { listeners.get('visibilitychange')?.(); },
    cleanup() { effects.forEach((effect) => effect.cleanup?.()); },
  };
}

test('rapid restart waits for the previous session final save, even while creation is pending', async () => {
  let resolveStart;
  const calls = [];
  const api = {
    startSession: async () => { calls.push('start'); if (calls.length === 1) return new Promise(r => { resolveStart = r; }); return { id: 'second' }; },
    saveProgress: async (id) => calls.push(`progress:${id}`),
    stopSession: async (id) => calls.push(`stop:${id}`),
  };
  const h = harness(api);
  h.render(); await flush();
  h.time(1000); h.render({ running: false }); h.render({ running: true }); await flush();
  assert.deepEqual(calls, ['start']);
  resolveStart({ id: 'first' }); await flush();
  assert.ok(calls.indexOf('stop:first') < calls.lastIndexOf('start'));
  h.cleanup(); await flush();
});

test('a background interruption ends at the last frame and stops accepting samples', async () => {
  const stops = [];
  let interrupts = 0;
  const h = harness({ startSession: async () => ({ id: 'one' }), saveProgress: async () => {},
    stopSession: async (id, data) => stops.push(data) });
  const hook = h.render({ onInterrupt: () => interrupts++ }); await flush();
  const closed = [{ class: 'close_eye', confidence: .9 }];
  for (const t of [0, 1000, 2000, 3000]) hook.sample(closed, t);
  h.time(4000); h.background(); hook.sample(closed, 10000); await flush();
  assert.equal(interrupts, 1);
  assert.equal(stops.length, 1);
  assert.equal(stops[0].status, 'interrupted');
  assert.equal(stops[0].monitoring_seconds, 4);
  assert.equal(stops[0].drowsy_seconds, 3);
  h.cleanup(); await flush(); assert.equal(stops.length, 1);
});

test('failed event checkpoint is retried with the same identity at the next sync', async () => {
  const batches = [];
  let fail = true;
  const h = harness({ startSession: async () => ({ id: 'one' }), stopSession: async () => {},
    saveProgress: async (id, data) => { batches.push(data); if (data.events.length && fail) { fail = false; throw Error('offline'); } } });
  const hook = h.render(); await flush();
  const closed = [{ class: 'close_eye', confidence: .9 }];
  for (const t of [0, 1000, 2000]) hook.sample(closed, t);
  hook.gap(); h.time(10000); h.tick(); await flush();
  h.time(20000); h.tick(); await flush();
  const withEvents = batches.filter(x => x.events.length);
  assert.equal(withEvents.length, 2);
  assert.equal(withEvents[0].events[0].client_event_id, withEvents[1].events[0].client_event_id);
  h.time(30000); h.tick(); await flush();
  assert.equal(batches.at(-1).events.length, 0);
  h.cleanup(); await flush();
});


test('rest and continue retain one session, accumulated data, and heartbeat while paused', async () => {
  const calls = [], progress = [], stops = [];
  const h = harness({
    startSession: async () => { calls.push('start'); return { id: 'original' }; },
    saveProgress: async (id, data) => { assert.equal(id, 'original'); progress.push(data); },
    stopSession: async (id, data) => { assert.equal(id, 'original'); stops.push(data); },
  });
  let hook = h.render(); await flush();
  const closed = [{ class: 'close_eye', confidence: .9 }];
  for (const t of [0, 1000, 2000, 3000]) hook.sample(closed, t);
  h.time(4000); hook.pause();
  h.render({ running: false, paused: true }); await flush();
  assert.equal(stops.length, 0);
  assert.equal(progress.at(-1).is_paused, true);
  h.time(64000); h.tick(); h.background(); await flush();
  assert.equal(stops.length, 0);
  assert.equal(progress.at(-1).monitoring_seconds, 4);
  // Mounting the camera before permission/health checks finish still keeps pause.
  h.render({ running: false, paused: true }); await flush();
  hook = h.render({ running: true, paused: false }); await flush();
  for (const t of [64000, 65000, 66000]) hook.sample(closed, t);
  h.time(67000); h.render({ running: false }); await flush();
  assert.deepEqual(calls, ['start']);
  assert.equal(stops.length, 1);
  assert.equal(stops[0].monitoring_seconds, 7);
  assert.equal(stops[0].episode_count, 2);
  assert.equal(stops[0].drowsy_seconds, 5);
  h.cleanup();
});

test('leaving rest for another page completes the paused session', async () => {
  const stops = [];
  const h = harness({ startSession: async () => ({ id: 'one' }), saveProgress: async () => {},
    stopSession: async (id, data) => stops.push(data) });
  h.render(); await flush();
  h.time(5000); h.render({ running: false, paused: true }); await flush();
  h.time(65000); h.render({ paused: false }); await flush();
  assert.equal(stops.length, 1);
  assert.equal(stops[0].monitoring_seconds, 5);
  assert.equal(stops[0].status, 'completed');
  h.cleanup();
});

test('web tab switches checkpoint without stopping the camera session or creating a new session', async () => {
  const starts = [], stops = [], progress = [];
  let interrupts = 0;
  const h = harness({
    startSession: async () => { starts.push('one'); return { id: 'one' }; },
    saveProgress: async (id, data) => { assert.equal(id, 'one'); progress.push(data); },
    stopSession: async (id, data) => stops.push(data),
  }, 'web');
  const hook = h.render({ onInterrupt: () => interrupts++ }); await flush();
  const open = [{ class: 'open_eye', confidence: .9 }];
  for (const t of [0, 1000, 2000]) hook.sample(open, t);
  h.time(2500); h.background(); h.visibility(); await flush();
  assert.equal(stops.length, 0);
  assert.equal(interrupts, 0);
  assert.equal(progress.at(-1).monitoring_seconds, 2.5);
  // If the browser delays capture, that interval is unknown rather than sleep.
  h.time(10000); h.tick(); h.visibility(); hook.sample(open, 10000); await flush();
  assert.equal(stops.length, 0);
  assert.equal(progress.at(-1).drowsy_seconds, 0);
  assert.ok(progress.at(-1).unknown_seconds >= 8);
  h.time(11000); hook.sample(open, 11000); h.render({ running: false }); await flush();
  assert.deepEqual(starts, ['one']);
  assert.equal(stops.length, 1);
  assert.equal(stops[0].status, 'completed');
  h.cleanup(); await flush();
  assert.equal(stops.length, 1);
});