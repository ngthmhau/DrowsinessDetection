import { test } from 'node:test';
import assert from 'node:assert/strict';
import { translate, translateContent } from '../src/shared/i18n/messages.js';
import { formatDuration, formatTimestamp } from '../src/features/history/formatHistory.js';

test('existing source languages both resolve to the selected language', () => {
  assert.equal(translate('Settings', 'vi'), 'Cài đặt');
  assert.equal(translate('Cài đặt', 'en'), 'Settings');
  assert.equal(translate('Settings', 'unknown'), 'Cài đặt');
});

test('mixed JSX children translate with correct spacing and retain numbers', () => {
  const output = translateContent([5, ' phút'], value => translate(value, 'en'));
  assert.equal(output.join(''), '5 minutes');
  assert.equal(translateContent(['Âm đã tải lên: ', 'Dashboard.wav'], value => translate(value, 'en')), 'Uploaded sound: Dashboard.wav');
});

test('interpolated names, filenames and URLs are preserved', () => {
  assert.equal(translate('Chỉ đường đến Settings, cách khoảng 250 m đường chim bay', 'en'), 'Directions to Settings, approximately 250 m away in a straight line');
  assert.equal(translate('Uploaded sound: âm báo English.mp3', 'vi'), 'Âm đã tải lên: âm báo English.mp3');
  assert.equal(translate('https://example.test/api', 'vi'), 'https://example.test/api');
});

test('React child nodes and unrecognized data are not converted to text', () => {
  const element = { type: 'span', props: { children: 'Settings' } };
  const output = translateContent(['Settings', element], value => translate(value, 'vi'));
  assert.equal(output[0], 'Cài đặt');
  assert.equal(output[1], element);
  assert.equal(translate('new-file.wav', 'vi'), 'new-file.wav');
});

test('known nested error messages are localized without translating identifiers', () => {
  assert.equal(translate('Không mở được camera: Camera chưa sẵn sàng', 'en'), 'Could not open the camera: Camera is not ready');
  assert.equal(translate('Could not open the camera: Camera is not ready', 'vi'), 'Không mở được camera: Camera chưa sẵn sàng');
  assert.equal(translate('close_eye', 'en'), 'Closed eyes');
  assert.equal(translate('eye_closed', 'vi'), 'Mắt nhắm');
});

test('history dates and durations follow the selected locale', () => {
  assert.equal(formatDuration(3900, 'vi-VN'), '1 giờ 5 phút');
  assert.equal(formatDuration(3900, 'en-US'), '1h 5m');
  assert.equal(formatDuration(-1, 'vi-VN'), '0 phút');
  assert.equal(formatTimestamp('bad-date', 'en-US'), '—');
  const input = '2026-12-09T08:00:00Z';
  assert.match(formatTimestamp(input, 'en-US'), /Dec/);
  assert.notEqual(formatTimestamp(input, 'en-US'), formatTimestamp(input, 'vi-VN'));
});
