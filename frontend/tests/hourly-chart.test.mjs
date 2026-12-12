import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDashboardHourlySeries, getVietnamHourlySeries, getHourlyAxis } from '../src/features/dashboard/dashboardDisplay.js';

test('chart contains every UTC hour and fills missing API hours with zero', () => {
  const rows = getDashboardHourlySeries([{ _id: 15, count: 14 }, { _id: 8, count: 2 }]);
  assert.equal(rows.length, 24);
  assert.equal(rows.reduce((total, row) => total + row.count, 0), 16);
  assert.equal(rows[14].count, 0);
  assert.equal(rows[15].count, 14);
  assert.equal(rows[15].utcRange, '15:00 – 16:00');
  assert.equal(rows[15].localRange, '22:00 – 23:00');
  assert.equal(rows[23].utcRange, '23:00 – 00:00');
  assert.equal(rows[16].localRange, '23:00 – 00:00');
});

test('axis uses integer ticks and always contains the largest count, including an empty chart', () => {
  assert.deepEqual(getHourlyAxis(14), { max: 16, ticks: [16, 12, 8, 4, 0] });
  for (const count of [0, 1, 3, 7, 25, 100, 1000]) {
    const axis = getHourlyAxis(count);
    assert.ok(axis.max >= count);
    assert.ok(axis.ticks.every(Number.isInteger));
    assert.equal(axis.ticks.at(-1), 0);
    assert.equal(axis.ticks[0], axis.max);
  }
});

test('duplicate records combine and invalid hours never create extra bars', () => {
  const rows = getDashboardHourlySeries([
    { _id: 15, count: 8 }, { _id: 15, count: 6 },
    { _id: 24, count: 100 }, { _id: -1, count: 100 }, { _id: 2, count: -3 },
  ]);
  assert.equal(rows[15].count, 14);
  assert.equal(rows.reduce((total, row) => total + row.count, 0), 14);
});

test('Vietnam chart orders local hours from midnight and moves counts with their UTC hours', () => {
  const rows = getVietnamHourlySeries([{ _id: 15, count: 14 }, { _id: 17, count: 3 }, { _id: 16, count: 2 }]);
  assert.deepEqual(rows.map(row => row.hour), Array.from({ length: 24 }, (_, hour) => hour));
  assert.equal(rows[0].utcHour, 17);
  assert.equal(rows[0].count, 3);
  assert.equal(rows[0].localRange, '00:00 – 01:00');
  assert.equal(rows[22].count, 14);
  assert.equal(rows[22].localRange, '22:00 – 23:00');
  assert.equal(rows[23].count, 2);
  assert.equal(rows[23].localRange, '23:00 – 00:00');
  assert.equal(rows.reduce((total, row) => total + row.count, 0), 19);
});