// Original synthesized sounds; no downloaded audio or additional packages.
const fs = require('fs');
const path = require('path');
const rate = 22050;
const destination = path.resolve(__dirname, '../assets');
function sound(name, seconds, build) {
  const samples = new Float64Array(Math.ceil(rate * seconds));
  function tone(start, duration, frequency, amplitude = 1, harmonics = [1, .12], decay = 0) {
    const begin = Math.floor(start * rate), length = Math.floor(duration * rate);
    let phase = 0;
    for (let i = 0; i < length && begin + i < samples.length; i++) {
      const t = i / rate, progress = i / length;
      const hz = typeof frequency === 'function' ? frequency(progress) : frequency;
      phase += 2 * Math.PI * hz / rate;
      const envelope = Math.min(1, t / .012) * Math.min(1, (duration - t) / .04) * Math.exp(-decay * t);
      const wave = harmonics.reduce((sum, level, index) => sum + level * Math.sin(phase * (index + 1)), 0);
      samples[begin + i] += wave * envelope * amplitude;
    }
  }
  build(tone);
  const peak = Math.max(...samples.map(Math.abs));
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write('RIFF'); buffer.writeUInt32LE(buffer.length - 8, 4); buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24); buffer.writeUInt32LE(rate * 2, 28); buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36); buffer.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buffer.writeInt16LE(Math.round(samples[i] / (peak || 1) * .62 * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(destination, name), buffer);
  console.log(`${name}: ${seconds}s, ${buffer.length} bytes`);
}
// Rapid alternating strikes with inharmonic partials emulate a twin-bell clock.
sound('alert-siren.wav', 2.1, tone => {
  for (let strike = 0; strike < 35; strike++) {
    const base = strike % 2 ? 980 : 1050;
    for (const [ratio, level] of [[1, .6], [2.756, .24], [5.404, .1], [8.933, .035]]) {
      tone(strike * .055, .16, base * ratio, level, [1], 28);
    }
  }
});
sound('alert-pulse.wav', 2.2, tone => {
  tone(0, 2.08, progress => 580 + 560 * (.5 - .5 * Math.cos(progress * Math.PI * 4)), 1, [1, 0, .25, 0, .08]);
});
sound('alert-urgent.wav', 2.4, tone => {
  for (const start of [0, .24, .48, 1.1, 1.34, 1.58]) {
    tone(start, .19, 920, 1, [1, 0, .3, 0, .09]);
  }
});
sound('break-chime.wav', 2, tone => {
  for (const [start, hz] of [[0, 523.25], [.28, 659.25], [.56, 783.99]]) tone(start, 1.4, hz, .7, [1, .28, .1], 3.5);
});
sound('break-melody.wav', 2.2, tone => {
  for (const [start, hz] of [[0, 659.25], [.32, 783.99], [.64, 1046.5], [1.04, 783.99]]) tone(start, 1.1, hz, .7, [1, .12, .02], 4);
});
sound('break-complete.wav', 1.8, tone => {
  tone(0, 1.2, 587.33, .65, [1, .18], 3);
  tone(.22, 1.2, 880, .65, [1, .18], 3);
  tone(.44, 1.3, 1174.66, .55, [1, .12], 3.8);
});
