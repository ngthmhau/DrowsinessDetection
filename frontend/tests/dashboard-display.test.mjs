import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDashboardDuration, getDashboardPeak, getMonitoringSummaryStats } from '../src/features/dashboard/dashboardDisplay.js';

test('dashboard durations match compact hour/minute design without wrapping at 24 hours', () => {
  assert.equal(formatDashboardDuration(70 * 3600 + 28 * 60), '70h 28p');
  assert.equal(formatDashboardDuration(3600 + 28 * 60), '1h 28p');
  assert.equal(formatDashboardDuration(3600 + 28 * 60, 'en-US'), '1h 28m');
  assert.equal(formatDashboardDuration(0), '0p');
  assert.equal(formatDashboardDuration(undefined), '0p');
});

test('peak UTC hour displays Vietnam time with midnight rollover', () => {
  assert.deepEqual(getDashboardPeak([{ _id: 15, count: 14 }]), {
    count: 14, utcLabel: '15:00', localLabel: '22:00',
  });
  assert.equal(getDashboardPeak([{ _id: 20, count: 2 }]).localLabel, '03:00');
  assert.equal(getDashboardPeak([{ _id: 17, count: 2 }]).localLabel, '00:00');
});

test('empty data has no invented peak and ties resolve consistently to the first UTC hour', () => {
  assert.deepEqual(getDashboardPeak(), { count: 0, utcLabel: null, localLabel: null });
  assert.equal(getDashboardPeak([{ _id: 10, count: 2 }, { _id: 5, count: 2 }]).utcLabel, '05:00');
  assert.equal(getDashboardPeak([{ _id: 25, count: 100 }, { _id: 3, count: 4 }]).count, 4);
});

test('overview and reports share all-time totals, labels, order and duration formatting', () => {
  const summary = { total_monitoring_seconds: 70 * 3600 + 28 * 60,
    total_alerts: 45, total_sessions: 48, average_session_seconds: 3600 + 28 * 60,
    sessions: [{ id: 'recent-only' }] };
  assert.deepEqual(getMonitoringSummaryStats(summary), [
    { label: 'Tổng thời gian', value: '70h28p', note: 'Giám sát' },
    { label: 'Cảnh báo', value: '45', note: 'Sự kiện đã lưu' },
    { label: 'Phiên giám sát', value: '48', note: 'Đã lưu' },
    { label: 'Thời lượng TB', value: '1h28p', note: 'Mỗi phiên' },
  ]);
  assert.equal(getMonitoringSummaryStats(summary, 'en-US')[3].value, '1h28m');
  assert.deepEqual(getMonitoringSummaryStats(null).map(row => row.value), ['0p', '0', '0', '0p']);
});