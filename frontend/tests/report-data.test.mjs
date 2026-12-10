import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/features/reporting/reportData.js';
import { translate } from '../src/shared/i18n/messages.js';

const now = new Date('2026-12-09T12:00:00Z');
test('report reads all-time totals rather than deriving counts from recent session lists', () => {
  const data = buildReport({ total_sessions: 250, total_alerts: 800 }, now);
  assert.equal(data.totalSessions, 250);
  assert.equal(data.totalAlerts, 800);
  assert.equal(data.empty, false);
});

test('comparison uses disjoint rolling UTC seven-day windows and excludes future records', () => {
  const data = buildReport({ alerts_by_day: [
    { _id: '2026-12-09', count: 2 }, { _id: '2026-12-03', count: 3 },
    { _id: '2026-12-02', count: 7 }, { _id: '2026-11-26', count: 4 },
    { _id: '2026-11-25', count: 100 }, { _id: '2026-12-10', count: 200 },
  ] }, now);
  assert.equal(data.currentWeek, 5);
  assert.equal(data.previousWeek, 11);
  assert.equal(data.change, -6);
});

test('UTC aggregation does not shift server days to the device timezone', () => {
  const data = buildReport({ alerts_by_day: [{ _id: '2026-12-02', count: 5 }] },
    new Date('2026-12-10T00:30:00+07:00'));
  assert.equal(data.currentWeek, 0);
  assert.equal(data.previousWeek, 5);
});

test('hour distribution preserves ties and never invents a peak when there are no alerts', () => {
  const data = buildReport({ alerts_by_hour: [
    { _id: 3, count: 5 }, { _id: 8, count: 2 }, { _id: 8, count: 3 },
    { _id: 24, count: 100 }, { _id: -1, count: 100 },
  ] }, now);
  assert.equal(data.hours.length, 24);
  assert.deepEqual(data.peakHours, [3, 8]);
  assert.deepEqual(buildReport(null, now).peakHours, []);
  assert.equal(buildReport(null, now).empty, true);
  assert.equal(buildReport({ total_sessions: 2 }, now).empty, false);
});

test('new reporting labels translate into the selected language', () => {
  assert.equal(translate('Tổng quan từ trước đến nay', 'en'), 'All-time overview');
  assert.equal(translate('Last 7 days', 'vi'), '7 ngày gần đây');
  assert.equal(translate('Giờ có nhiều cảnh báo nhất', 'en'), 'Hours with the most alerts');
});
