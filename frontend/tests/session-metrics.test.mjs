import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSessionMetrics } from '../src/features/live/sessionMetrics.js';

const closed = [{ class: 'close_eye', confidence: 0.9 }];
const open = [{ class: 'open_eye', confidence: 0.8 }];

test('a five-second closure counts the whole episode including its initial threshold period', () => {
  const tracker = createSessionMetrics(0);
  for (let now = 0; now <= 5000; now += 1000) tracker.sample(closed, now);
  tracker.sample(open, 6000);
  const result = tracker.finish(7000);
  assert.equal(result.episode_count, 1);
  assert.equal(result.drowsy_seconds, 5);
  assert.equal(result.longest_drowsy_seconds, 5);
  assert.equal(result.events[0].duration_seconds, 5);
  assert.equal(result.events[0].is_complete, true);
  assert.equal(result.monitoring_seconds, 7);
  assert.equal(result.observed_seconds + result.unknown_seconds, 7);
});

test('blinks below threshold do not count and separate episodes do not merge', () => {
  const tracker = createSessionMetrics(0);
  tracker.sample(closed, 0); tracker.sample(closed, 500); tracker.sample(open, 750);
  for (const now of [2000, 3000, 4000]) tracker.sample(closed, now);
  tracker.sample(open, 5000);
  for (const now of [6000, 7000, 8000, 9000]) tracker.sample(closed, now);
  const result = tracker.finish(9000);
  assert.equal(result.episode_count, 2);
  assert.equal(result.drowsy_seconds, 5);
  assert.equal(result.longest_drowsy_seconds, 3);
});

test('missing detections and network gaps are not counted as sleep or observation', () => {
  const tracker = createSessionMetrics(0);
  for (const now of [0, 1000, 2000]) tracker.sample(closed, now);
  tracker.sample([], 3000);
  tracker.sample(closed, 12000);
  tracker.sample(closed, 13000);
  const result = tracker.finish(20000);
  assert.equal(result.drowsy_seconds, 3);
  assert.equal(result.observed_seconds, 3);
  assert.equal(result.unknown_seconds, 17);
  assert.equal(result.episode_count, 2);
});

test('pending finalized events survive failed saves and acknowledgments cannot lose updates', () => {
  const tracker = createSessionMetrics(0);
  for (const now of [0, 1000, 2000]) tracker.sample(closed, now);
  const active = tracker.snapshot(2000);
  tracker.sample(closed, 3000); tracker.sample(open, 4000);
  tracker.acknowledge(active.events);
  const final = tracker.snapshot(4000);
  assert.equal(final.events[0].duration_seconds, 3);
  tracker.acknowledge(final.events);
  assert.equal(tracker.snapshot(5000).events.length, 0);
  assert.equal(tracker.snapshot(5000).drowsy_seconds, 3);
  assert.ok(final.revision > active.revision);
});

test('stopping caps a closure at the last sampled frame and freezes duration', () => {
  const tracker = createSessionMetrics(0);
  for (const now of [0, 1000, 2000, 3000]) tracker.sample(closed, now);
  assert.equal(tracker.finish(4500).drowsy_seconds, 3);
  tracker.sample(closed, 10000);
  assert.equal(tracker.snapshot(20000).monitoring_seconds, 4.5);
});

test('a gap or low-confidence face terminates continuity even when detections return', () => {
  const tracker = createSessionMetrics(0);
  tracker.sample(closed, 0); tracker.sample(closed, 500);
  tracker.gap(); tracker.sample(closed, 2000); tracker.sample(closed, 2500);
  tracker.sample([{ class: 'close_eye', confidence: 0.1 }], 3500);
  assert.equal(tracker.finish(4000).episode_count, 0);
});


test('rest time is excluded and closed-eye episodes do not span a break', () => {
  const tracker = createSessionMetrics(0);
  for (const t of [0, 1000, 2000, 3000]) tracker.sample(closed, t);
  tracker.pause(4000);
  tracker.sample(closed, 50000);
  const paused = tracker.snapshot(64000);
  assert.equal(paused.monitoring_seconds, 4);
  assert.equal(paused.unknown_seconds, 1);
  assert.equal(paused.drowsy_seconds, 3);
  assert.equal(paused.is_paused, true);
  tracker.resume(64000);
  tracker.sample(closed, 63000); // stale response captured during rest
  for (const t of [64000, 65000, 66000]) tracker.sample(closed, t);
  const final = tracker.finish(67000);
  assert.equal(final.monitoring_seconds, 7);
  assert.equal(final.elapsed_seconds, 67);
  assert.equal(final.episode_count, 2);
  assert.equal(final.drowsy_seconds, 5);
  assert.equal(final.events[1].started_offset_seconds, 64);
  assert.equal(final.observed_seconds + final.unknown_seconds, 7);
});

test('stopping during rest freezes monitoring at pause time', () => {
  const tracker = createSessionMetrics(0);
  tracker.pause(10000);
  tracker.pause(20000); // repeated pause is idempotent
  const final = tracker.finish(70000);
  assert.equal(final.monitoring_seconds, 10);
  assert.equal(final.elapsed_seconds, 70);
  assert.equal(final.is_paused, false);
});
