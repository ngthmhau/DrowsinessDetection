import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modeDistribution, parseReportDate, presetRange, vietnamToday } from '../src/features/reporting/reportPeriodData.js';

test('period presets use Vietnam midnight and inclusive calendar days', () => {
  const now = new Date('2026-12-11T18:00:00Z');
  assert.equal(vietnamToday(now), '2026-12-12');
  assert.deepEqual(presetRange('7', now), { start: '2026-12-06', end: '2026-12-12' });
  assert.deepEqual(presetRange('30', now), { start: '2026-11-13', end: '2026-12-12' });
  assert.deepEqual(presetRange('all', now), { start: null, end: '2026-12-12' });
});
test('custom dates reject impossible days and accept leap days', () => {
  assert.equal(parseReportDate('29/02/2024'), '2024-02-29');
  for (const date of ['29/02/2025', '31/04/2026', '12/13/2026', 'abc']) assert.equal(parseReportDate(date), null);
});
test('mode proportions include legacy unknown modes and never fabricate percentages', () => {
  const rows = modeDistribution([{ _id: 'driving', count: 6 }, { _id: 'study', count: 3 }, { _id: null, count: 1 }]);
  assert.deepEqual(rows.map(row => row.percent), [60, 30, 10]);
  assert.deepEqual(modeDistribution().map(row => row.percent), [0, 0, 0]);
});
