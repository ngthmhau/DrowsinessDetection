import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDrowsinessDetector } from '../src/features/live/drowsinessDetector.js';
import { createSessionMetrics } from '../src/features/live/sessionMetrics.js';

const closed = [{ class: 'close_eye', confidence: 0.9 }];
const open = [{ class: 'open_eye', confidence: 0.9 }];

test('audible warning and saved episode both begin at 1 second, not before', () => {
  const detector = createDrowsinessDetector();
  const metrics = createSessionMetrics(0);
  for (const now of [0, 500, 999]) {
    assert.equal(detector.update(closed, now).isDrowsy, false);
    metrics.sample(closed, now);
  }
  assert.equal(metrics.snapshot(999).episode_count, 0);
  assert.equal(detector.update(closed, 1000).isDrowsy, true);
  metrics.sample(closed, 1000);
  assert.equal(metrics.snapshot(1000).episode_count, 1);
  assert.equal(metrics.snapshot(1000).drowsy_seconds, 1);
});

test('a blink and low-confidence frames do not trigger the shorter threshold', () => {
  const detector = createDrowsinessDetector();
  detector.update(closed, 0); detector.update(closed, 500);
  assert.equal(detector.update(open, 1000).isDrowsy, false);
  assert.equal(detector.update(closed, 1500).isDrowsy, false);
  detector.reset();
  for (const now of [0, 500, 1000, 1500, 2000]) {
    assert.equal(detector.update([{ class: 'eye_closed', confidence: 0.4 }], now).isDrowsy, false);
  }
});
