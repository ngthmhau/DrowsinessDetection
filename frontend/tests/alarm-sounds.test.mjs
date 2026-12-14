import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const moduleUrl = new URL('../src/features/settings/alarmSounds.js', import.meta.url);
const source = fs.readFileSync(moduleUrl, 'utf8').replace(/export (const|function) /g, '$1 ');
const { getAlarmOptions, getAlarmSource } = new Function('require', `${source}; return { getAlarmOptions, getAlarmSource };`)(
  relative => new URL(relative, moduleUrl),
);

test('saved alarm IDs select the right sound set and unknown IDs use the appropriate default', () => {
  for (const kind of ['drowsiness', 'break']) {
    const options = getAlarmOptions(kind);
    assert.deepEqual(options.map(option => option.id), ['classic', 'soft', 'double']);
    for (const option of options) assert.equal(getAlarmSource(option.id, kind).href, option.source.href);
    assert.equal(getAlarmSource('unknown', kind).href, options[0].source.href);
  }
  assert.notEqual(getAlarmSource('classic').href, getAlarmSource('classic', 'break').href);
});

test('all six bundled sounds are distinct, non-silent PCM WAV files with faded ends', () => {
  const hashes = new Set();
  for (const kind of ['drowsiness', 'break']) for (const option of getAlarmOptions(kind)) {
    const wav = fs.readFileSync(option.source);
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert.equal(wav.readUInt16LE(20), 1);
    assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    assert.equal(wav.readUInt32LE(40), wav.length - 44);
    const duration = (wav.length - 44) / wav.readUInt32LE(28);
    assert.ok(duration >= 1.5 && duration <= 2.5);
    let peak = 0;
    for (let i = 44; i < wav.length; i += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(i)));
    assert.ok(peak > 1000 && peak < 22000);
    assert.equal(wav.readInt16LE(44), 0);
    assert.equal(wav.readInt16LE(wav.length - 2), 0);
    hashes.add(createHash('sha256').update(wav).digest('hex'));
  }
  assert.equal(hashes.size, 6);
});
